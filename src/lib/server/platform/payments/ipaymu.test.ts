// @vitest-environment node
import { createHash, createHmac } from 'node:crypto';
import { describe, expect, test, vi } from 'vitest';
import {
	createIpaymuClient,
	formatTimestamp,
	signRequest,
	verifyCallbackSignature,
	type IpaymuRedirectRequest
} from './ipaymu.ts';

// Expected values are computed here with node:crypto directly, not by calling the implementation.
function sha256Hex(value: string): string {
	return createHash('sha256').update(value).digest('hex');
}

function hmacHex(key: string, value: string): string {
	return createHmac('sha256', key).update(value).digest('hex');
}

describe('signRequest', () => {
	test('matches an independent HMAC over POST:va:bodyHash:apiKey', () => {
		const body = '{"product":["Order SX-1"],"price":[15000]}';
		const va = '1234';
		const apiKey = 'apiKey-test';

		const expected = hmacHex(apiKey, `POST:${va}:${sha256Hex(body)}:${apiKey}`);

		expect(signRequest(body, va, apiKey)).toBe(expected);
	});

	test('matches a fixed literal vector', () => {
		expect(signRequest('{"product":["Order SX-1"],"price":[15000]}', '1234', 'apiKey-test')).toBe(
			'4815b4f0114c0542b92c0561936730f0110cbbfe1a98932defebc416d250e977'
		);
	});

	test('the body hash is lowercase hex and the signature changes with the body', () => {
		const first = signRequest('{"a":1}', '1234', 'k');
		const second = signRequest('{"a":2}', '1234', 'k');
		expect(first).toMatch(/^[0-9a-f]{64}$/);
		expect(first).not.toBe(second);
	});
});

describe('formatTimestamp', () => {
	test('formats in Asia/Jakarta time (UTC+7)', () => {
		expect(formatTimestamp(new Date('2026-01-01T00:00:00.000Z'))).toBe('20260101070000');
	});

	test('rolls over the date boundary', () => {
		expect(formatTimestamp(new Date('2026-12-31T20:30:05.000Z'))).toBe('20270101033005');
	});
});

// The callback payload in its canonical form: ints and bools normalised, additional_info defaulted,
// keys sorted, and `/` escaped as `\/`. The literal string is the vector the signature is taken over.
const CANONICAL_CALLBACK =
	'{"additional_info":[],"is_escrow":false,"paid_off":0,"reference_id":"pay-1","status_code":1,"total":15000,"trx_id":123,"url":"https:\\/\\/x\\/y"}';
const VA = '1234';
const CALLBACK_SIGNATURE = hmacHex(VA, CANONICAL_CALLBACK);

function callbackPayload(): Record<string, unknown> {
	return {
		// Deliberately not the canonical types: strings and a 0/1 bool, as iPaymu may send them.
		trx_id: '123',
		status_code: '1',
		paid_off: 0,
		is_escrow: 0,
		reference_id: 'pay-1',
		total: 15000,
		url: 'https://x/y'
	};
}

describe('verifyCallbackSignature', () => {
	test('accepts the signature over the canonical payload', () => {
		expect(CALLBACK_SIGNATURE).toBe(
			'44529e7ccc98c62c9fcd24ecb168cdd9c7385a65082de6882854e78a51c35f79'
		);
		expect(verifyCallbackSignature(callbackPayload(), CALLBACK_SIGNATURE, VA)).toBe(true);
	});

	test('a payload signed by iPaymu round-trips after normalisation', () => {
		// The same callback in canonical types must verify against the same signature.
		const canonical = { ...callbackPayload(), trx_id: 123, status_code: 1, is_escrow: false };
		expect(verifyCallbackSignature(canonical, CALLBACK_SIGNATURE, VA)).toBe(true);
	});

	test('ignores key order', () => {
		const reordered = Object.fromEntries(Object.entries(callbackPayload()).reverse());
		expect(verifyCallbackSignature(reordered, CALLBACK_SIGNATURE, VA)).toBe(true);
	});

	test('ignores the signature field itself', () => {
		const withSignature = { ...callbackPayload(), signature: 'anything' };
		expect(verifyCallbackSignature(withSignature, CALLBACK_SIGNATURE, VA)).toBe(true);
	});

	test('rejects a tampered payload', () => {
		const tampered = { ...callbackPayload(), total: 1 };
		expect(verifyCallbackSignature(tampered, CALLBACK_SIGNATURE, VA)).toBe(false);
	});

	test('rejects a signature made with another key', () => {
		expect(verifyCallbackSignature(callbackPayload(), CALLBACK_SIGNATURE, '9999')).toBe(false);
	});

	test('rejects a missing or malformed signature header', () => {
		expect(verifyCallbackSignature(callbackPayload(), null, VA)).toBe(false);
		expect(verifyCallbackSignature(callbackPayload(), undefined, VA)).toBe(false);
		expect(verifyCallbackSignature(callbackPayload(), '', VA)).toBe(false);
		expect(verifyCallbackSignature(callbackPayload(), 'abc', VA)).toBe(false);
	});

	test('escapes slashes: a signature over unescaped JSON does not verify', () => {
		const unescaped = CANONICAL_CALLBACK.replaceAll('\\/', '/');
		const wrong = hmacHex(VA, unescaped);
		expect(verifyCallbackSignature(callbackPayload(), wrong, VA)).toBe(false);
	});

	test('treats a null additional_info as an empty array', () => {
		const withNull = { ...callbackPayload(), additional_info: null };
		expect(verifyCallbackSignature(withNull, CALLBACK_SIGNATURE, VA)).toBe(true);
	});
});

describe('createIpaymuClient', () => {
	const now = new Date('2026-01-01T00:00:00.000Z');
	const request: IpaymuRedirectRequest = {
		referenceId: 'pay-1',
		orderNumber: 'SX-ABC-1234',
		amountIdr: 15000,
		buyer: { name: 'Ada', email: 'ada@example.test' },
		returnUrl: 'https://shop.test/checkout/return?order=SX-ABC-1234',
		cancelUrl: 'https://shop.test/checkout/return?order=SX-ABC-1234&status=cancelled',
		notifyUrl: 'https://shop.test/api/payments/ipaymu/notify'
	};

	function fakeFetch(response: Response) {
		return vi.fn<typeof fetch>(async () => response.clone());
	}

	function jsonResponse(body: unknown, status = 200): Response {
		return new Response(JSON.stringify(body), {
			status,
			headers: { 'Content-Type': 'application/json' }
		});
	}

	const success = {
		Status: 200,
		Message: 'Success',
		Data: { SessionID: 'SESSION-1', Url: 'https://my.ipaymu.com/payment/abc' }
	};

	test('posts to the sandbox payment endpoint with signed headers and the expected body', async () => {
		const fetch = fakeFetch(jsonResponse(success));
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: true,
			fetch,
			now: () => now
		});

		const session = await client.createRedirect(request);

		expect(session).toEqual({ sessionId: 'SESSION-1', url: 'https://my.ipaymu.com/payment/abc' });
		expect(fetch).toHaveBeenCalledTimes(1);

		const [url, init] = fetch.mock.calls[0]!;
		expect(url).toBe('https://sandbox.ipaymu.com/api/v2/payment');
		expect(init?.method).toBe('POST');

		const headers = init?.headers as Record<string, string>;
		expect(headers['Content-Type']).toBe('application/json');
		expect(headers.va).toBe(VA);
		expect(headers.timestamp).toBe('20260101070000');

		const body = init?.body as string;
		expect(headers.signature).toBe(
			hmacHex('apiKey-test', `POST:${VA}:${sha256Hex(body)}:apiKey-test`)
		);

		expect(JSON.parse(body)).toEqual({
			product: ['Order SX-ABC-1234'],
			qty: [1],
			price: [15000],
			description: ['Order SX-ABC-1234'],
			returnUrl: request.returnUrl,
			cancelUrl: request.cancelUrl,
			notifyUrl: request.notifyUrl,
			referenceId: 'pay-1',
			buyerName: 'Ada',
			buyerEmail: 'ada@example.test',
			expired: 24
		});
	});

	test('includes buyerPhone only when one is given, and uses production hosts when not sandbox', async () => {
		const fetch = fakeFetch(jsonResponse(success));
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: false,
			fetch,
			now: () => now
		});

		await client.createRedirect({ ...request, buyer: { ...request.buyer, phone: '08123' } });

		const [url, init] = fetch.mock.calls[0]!;
		expect(url).toBe('https://my.ipaymu.com/api/v2/payment');
		expect(JSON.parse(init?.body as string)).toMatchObject({ buyerPhone: '08123' });
	});

	test('throws the gateway message when Status is not 200', async () => {
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: true,
			fetch: fakeFetch(
				jsonResponse({ Status: 400, Message: 'Invalid signature', Data: null }, 400)
			),
			now: () => now
		});

		await expect(client.createRedirect(request)).rejects.toThrow('Invalid signature');
	});

	test('throws when Data is missing even with Status 200', async () => {
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: true,
			fetch: fakeFetch(jsonResponse({ Status: 200, Message: 'Success' })),
			now: () => now
		});

		await expect(client.createRedirect(request)).rejects.toThrow(/iPaymu refused/);
	});

	test('throws when the response is not JSON', async () => {
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: true,
			fetch: fakeFetch(new Response('<html>Bad Gateway</html>', { status: 502 })),
			now: () => now
		});

		await expect(client.createRedirect(request)).rejects.toThrow(/non-JSON response \(HTTP 502\)/);
	});

	test('propagates network failures', async () => {
		const client = createIpaymuClient({
			va: VA,
			apiKey: 'apiKey-test',
			sandbox: true,
			fetch: vi.fn<typeof fetch>(async () => {
				throw new TypeError('fetch failed');
			}),
			now: () => now
		});

		await expect(client.createRedirect(request)).rejects.toThrow('fetch failed');
	});
});
