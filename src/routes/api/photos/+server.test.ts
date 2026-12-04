import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './+server';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('GET /api/photos', () => {
	it('returns a retryable, targeted rate-limit response', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 429 })));

		const response = await GET({
			url: new URL('https://wildlife.example/api/photos')
		} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(429);
		expect(response.headers.get('Retry-After')).toBe('60');
		expect(response.headers.get('Cache-Control')).toBe('no-store');
		await expect(response.json()).resolves.toMatchObject({
			error: {
				code: 'UPSTREAM_RATE_LIMITED',
				retryable: true
			}
		});
	});

	it('marks successful feed responses as cacheable', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ total_results: 0, page: 1, per_page: 30, results: [] }), {
					headers: { 'Content-Type': 'application/json' }
				})
			)
		);

		const response = await GET({
			url: new URL('https://wildlife.example/api/photos')
		} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(200);
		expect(response.headers.get('Cache-Control')).toBe(
			'public, s-maxage=120, stale-while-revalidate=600'
		);
	});

	it('returns an unavailable error for upstream server failures', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));

		const response = await GET({
			url: new URL('https://wildlife.example/api/photos')
		} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(503);
		await expect(response.json()).resolves.toMatchObject({
			error: {
				code: 'UPSTREAM_UNAVAILABLE',
				retryable: true
			}
		});
	});

	it('returns a timeout response when the upstream request times out', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 504 })));

		const response = await GET({
			url: new URL('https://wildlife.example/api/photos')
		} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(504);
		await expect(response.json()).resolves.toMatchObject({
			error: {
				code: 'UPSTREAM_TIMEOUT',
				retryable: true
			}
		});
	});

	it('rejects invalid query parameters before calling upstream', async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);

		const response = await GET({
			url: new URL('https://wildlife.example/api/photos?page=-1')
		} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(400);
		expect(fetchMock).not.toHaveBeenCalled();
		await expect(response.json()).resolves.toMatchObject({
			error: { code: 'BAD_REQUEST', retryable: false }
		});
	});
});
