import { m } from '#lib/paraglide/messages.js';
import type {
	AccountSubtype,
	AccountType,
	JournalCategory,
	JournalKind,
	NormalBalance
} from '#modules/accounting/index.ts';

export function accountTypeLabel(type: AccountType): string {
	const labels: Record<AccountType, () => string> = {
		asset: m.admin_accounting_type_asset,
		liability: m.admin_accounting_type_liability,
		equity: m.admin_accounting_type_equity,
		revenue: m.admin_accounting_type_revenue,
		expense: m.admin_accounting_type_expense
	};
	return labels[type]();
}

export function subtypeLabel(subtype: AccountSubtype): string {
	const labels: Record<AccountSubtype, () => string> = {
		current_asset: m.admin_accounting_subtype_current_asset,
		fixed_asset: m.admin_accounting_subtype_fixed_asset,
		current_liability: m.admin_accounting_subtype_current_liability,
		long_term_liability: m.admin_accounting_subtype_long_term_liability,
		equity: m.admin_accounting_subtype_equity,
		operating_revenue: m.admin_accounting_subtype_operating_revenue,
		other_revenue: m.admin_accounting_subtype_other_revenue,
		cogs: m.admin_accounting_subtype_cogs,
		operating_expense: m.admin_accounting_subtype_operating_expense,
		depreciation: m.admin_accounting_subtype_depreciation,
		interest: m.admin_accounting_subtype_interest,
		tax: m.admin_accounting_subtype_tax
	};
	return labels[subtype]();
}

export function normalBalanceLabel(side: NormalBalance): string {
	return side === 'debit' ? m.admin_accounting_debit() : m.admin_accounting_credit();
}

export function kindLabel(kind: JournalKind): string {
	const labels: Record<JournalKind, () => string> = {
		manual: m.admin_accounting_kind_manual,
		sale: m.admin_accounting_kind_sale,
		sale_reversal: m.admin_accounting_kind_sale_reversal,
		order_refund: m.admin_accounting_kind_order_refund,
		return_refund: m.admin_accounting_kind_return_refund,
		opening_balance: m.admin_accounting_kind_opening_balance,
		void: m.admin_accounting_kind_void
	};
	return labels[kind]();
}

export function categoryLabel(category: JournalCategory): string {
	const labels: Record<JournalCategory, () => string> = {
		operating: m.admin_accounting_category_operating,
		investing: m.admin_accounting_category_investing,
		financing: m.admin_accounting_category_financing
	};
	return labels[category]();
}

export function providerLabel(provider: string): string {
	const labels: Record<string, () => string> = {
		manual: m.admin_accounting_provider_manual,
		qris: m.admin_accounting_provider_qris,
		ipaymu: m.admin_accounting_provider_ipaymu,
		default: m.admin_accounting_provider_default
	};
	return (labels[provider] ?? (() => provider))();
}
