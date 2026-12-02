import { newId, type Clock } from '#shared';
import {
	JournalConflictError,
	jakartaDate,
	SETTING_KEYS,
	type AccountingOrderSource,
	type AccountingRepository,
	type AccountingReturnRef,
	type AccountRecord,
	type JournalKind,
	type JournalRecord,
	type JournalCategory,
	type JournalSourceEvent,
	type JournalSourceType,
	type PostingOutcome
} from '../domain/accounting.ts';
import {
	buildOrderRefundLines,
	buildReturnRefundLines,
	buildSaleLines,
	checkBalancedLines,
	mirrorLines,
	POSTING_ACCOUNTS,
	resolveCashCode,
	type PostingLine
} from './posting.ts';

export interface PostingEngine {
	/** Sale journal for a paid order. Idempotent per order. */
	postSale(orderId: string, paidAt?: Date | null): Promise<PostingOutcome>;
	/** Exact mirror of the sale journal when a paid order is cancelled. */
	reverseSale(orderId: string): Promise<PostingOutcome>;
	/** Refund of a delivered order, when a sale journal exists. */
	postOrderRefund(orderId: string): Promise<PostingOutcome>;
	/** Refund journal for a return that has been refunded or completed with an amount. */
	postReturnRefund(refund: AccountingReturnRef): Promise<PostingOutcome>;
	/** Posts whatever the order's current state implies. Repeats are no-ops. */
	backfillOrder(orderId: string): Promise<PostingOutcome[]>;
	/** Whether event-driven posting is switched on in settings. */
	isAutoPostEnabled(): Promise<boolean>;
}

export interface PostingEngineDeps {
	repository: AccountingRepository;
	orders: AccountingOrderSource;
	clock: Clock;
	ensureSeeded: () => Promise<void>;
}

interface Draft {
	readonly kind: JournalKind;
	readonly category: JournalCategory;
	readonly sourceType: JournalSourceType | null;
	readonly sourceId: string | null;
	readonly sourceEvent: JournalSourceEvent | null;
	readonly reversesJournalId: string | null;
	readonly entryDate: string;
	readonly description: string;
	readonly memo: Record<string, unknown>;
	readonly lines: readonly PostingLine[];
}

/**
 * The automatic rules. Each method is idempotent: the unique source key on the journal table
 * decides whether a journal already exists, and a racing insert that loses is reported as 'exists'.
 */
export function createPostingEngine(deps: PostingEngineDeps): PostingEngine {
	const { repository, orders, clock } = deps;

	async function accountsByCode(): Promise<Map<string, AccountRecord>> {
		const accounts = await repository.listAccounts();
		return new Map(accounts.map((account) => [account.code, account]));
	}

	async function post(draft: Draft): Promise<PostingOutcome> {
		if (draft.lines.length === 0) return 'skipped';

		const problems = checkBalancedLines(draft.lines);
		if (problems.length) {
			throw new Error(`Automatic ${draft.kind} journal is unbalanced: ${problems.join('; ')}`);
		}

		const accounts = await accountsByCode();
		const lines = draft.lines.map((line, index) => {
			const account = accounts.get(line.accountCode);
			if (!account) throw new Error(`Chart of accounts is missing ${line.accountCode}`);
			return {
				id: newId(),
				accountId: account.id,
				debit: line.debit,
				credit: line.credit,
				memo: line.memo,
				lineNo: index + 1
			};
		});

		try {
			await repository.postJournal({
				id: newId(),
				entryDate: draft.entryDate,
				description: draft.description,
				category: draft.category,
				kind: draft.kind,
				sourceType: draft.sourceType,
				sourceId: draft.sourceId,
				sourceEvent: draft.sourceEvent,
				reversesJournalId: draft.reversesJournalId,
				counterparty: null,
				memoJson: JSON.stringify(draft.memo),
				createdBy: null,
				createdAt: clock.now(),
				lines
			});
		} catch (error) {
			if (error instanceof JournalConflictError) return 'exists';
			throw error;
		}
		return 'posted';
	}

	async function findBySource(
		sourceType: JournalSourceType,
		sourceId: string,
		sourceEvent: JournalSourceEvent
	): Promise<JournalRecord | null> {
		return repository.findJournalBySource(sourceType, sourceId, sourceEvent);
	}

	/** Code of the cash account a journal received money into (its first debit on a cash account). */
	async function cashCodeOf(journalId: string): Promise<string | null> {
		const [lines, accounts] = await Promise.all([
			repository.listJournalLines(journalId),
			repository.listAccounts()
		]);
		const cash = new Map(
			accounts.filter((account) => account.isCash).map((account) => [account.id, account.code])
		);
		const line = lines.find((entry) => entry.debit > 0 && cash.has(entry.accountId));
		return line ? (cash.get(line.accountId) ?? null) : null;
	}

	async function postSale(orderId: string, paidAt?: Date | null): Promise<PostingOutcome> {
		await deps.ensureSeeded();
		if (await findBySource('order', orderId, 'paid')) return 'exists';

		const order = await orders.getOrder(orderId);
		if (!order) return 'skipped';

		const settings = await repository.listSettings();
		const cashCode = resolveCashCode(settings, order.paymentProvider);
		const variantIds = order.items.flatMap((item) => (item.variantId ? [item.variantId] : []));
		const costs = await repository.getVariantCosts(variantIds);
		const lines = buildSaleLines(order, cashCode, (variantId) => costs.get(variantId)?.cost ?? 0);

		return post({
			kind: 'sale',
			category: 'operating',
			sourceType: 'order',
			sourceId: orderId,
			sourceEvent: 'paid',
			reversesJournalId: null,
			entryDate: jakartaDate(paidAt ?? order.paidAt ?? order.placedAt),
			description: `Penjualan ${order.orderNumber}`,
			memo: { orderNumber: order.orderNumber, grandTotal: order.grandTotal },
			lines
		});
	}

	async function reverseSale(orderId: string): Promise<PostingOutcome> {
		await deps.ensureSeeded();
		if (await findBySource('order', orderId, 'cancelled')) return 'exists';

		const sale = await findBySource('order', orderId, 'paid');
		if (!sale) return 'skipped';

		const [saleLines, accounts] = await Promise.all([
			repository.listJournalLines(sale.id),
			repository.listAccounts()
		]);
		const codeById = new Map(accounts.map((account) => [account.id, account.code]));
		const original = saleLines.map((line) => {
			const accountCode = codeById.get(line.accountId);
			if (!accountCode) throw new Error(`Journal ${sale.number} references an unknown account`);
			return { accountCode, debit: line.debit, credit: line.credit, memo: line.memo };
		});

		return post({
			kind: 'sale_reversal',
			category: sale.category,
			sourceType: 'order',
			sourceId: orderId,
			sourceEvent: 'cancelled',
			reversesJournalId: sale.id,
			entryDate: jakartaDate(clock.now()),
			description: `Pembatalan ${sale.description}`,
			memo: { reverses: sale.number },
			lines: mirrorLines(original)
		});
	}

	async function postOrderRefund(orderId: string): Promise<PostingOutcome> {
		await deps.ensureSeeded();
		if (await findBySource('order', orderId, 'refunded')) return 'exists';

		const sale = await findBySource('order', orderId, 'paid');
		if (!sale) return 'skipped';

		const order = await orders.getOrder(orderId);
		if (!order) return 'skipped';

		const settings = await repository.listSettings();
		const cashCode =
			(await cashCodeOf(sale.id)) ?? resolveCashCode(settings, order.paymentProvider);

		return post({
			kind: 'order_refund',
			category: 'operating',
			sourceType: 'order',
			sourceId: orderId,
			sourceEvent: 'refunded',
			reversesJournalId: null,
			entryDate: jakartaDate(clock.now()),
			description: `Refund pesanan ${order.orderNumber}`,
			memo: { orderNumber: order.orderNumber, grandTotal: order.grandTotal },
			lines: buildOrderRefundLines(order, cashCode)
		});
	}

	async function postReturnRefund(refund: AccountingReturnRef): Promise<PostingOutcome> {
		await deps.ensureSeeded();
		if (refund.status !== 'refunded' && refund.status !== 'completed') return 'skipped';
		if (!refund.refundAmount) return 'skipped';
		if (await findBySource('return', refund.returnId, 'return_refunded')) return 'exists';

		let creditCode: string;
		if (refund.resolution === 'gift_card') {
			creditCode = POSTING_ACCOUNTS.giftCardLiability;
		} else {
			const sale = await findBySource('order', refund.orderId, 'paid');
			const saleCash = sale ? await cashCodeOf(sale.id) : null;
			creditCode = saleCash ?? resolveCashCode(await repository.listSettings(), null);
		}

		return post({
			kind: 'return_refund',
			category: 'operating',
			sourceType: 'return',
			sourceId: refund.returnId,
			sourceEvent: 'return_refunded',
			reversesJournalId: null,
			entryDate: jakartaDate(clock.now()),
			description: `Retur ${refund.returnId}`,
			memo: { orderId: refund.orderId, resolution: refund.resolution },
			lines: buildReturnRefundLines(refund.refundAmount, creditCode)
		});
	}

	return {
		postSale,
		reverseSale,
		postOrderRefund,
		postReturnRefund,

		async backfillOrder(orderId) {
			const order = await orders.getOrder(orderId);
			if (!order) return [];

			const outcomes: PostingOutcome[] = [];
			if (order.paidAt) {
				outcomes.push(await postSale(orderId, order.paidAt));
				if (order.status === 'cancelled') outcomes.push(await reverseSale(orderId));
			}
			if (order.status === 'refunded') outcomes.push(await postOrderRefund(orderId));
			return outcomes;
		},

		async isAutoPostEnabled() {
			const settings = await repository.listSettings();
			return settings[SETTING_KEYS.autoPost] !== 'false';
		}
	};
}
