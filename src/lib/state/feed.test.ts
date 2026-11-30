import { describe, expect, it, vi } from 'vitest';
import type { PaginatedResponse, PhotoItem } from '#lib/types/photos';
import { FeedController, PhotoRequestError, type PhotoPageFetcher } from './feed.svelte';

function createPhoto(id: number): PhotoItem {
	return {
		id,
		uuid: `photo-${id}`,
		photoId: id,
		observedAt: null,
		title: `Wildlife ${id}`,
		alt: `Wildlife ${id}`,
		description: null,
		locationName: null,
		latitude: null,
		longitude: null,
		speciesName: null,
		commonName: null,
		iconicTaxonName: null,
		observerName: null,
		observerLogin: null,
		sourceUrl: `https://www.inaturalist.org/observations/${id}`,
		source: {
			photoId: id,
			licenceCode: null,
			originalUrl: `https://example.com/${id}/original.jpg`,
			squareUrl: `https://example.com/${id}/square.jpg`,
			smallUrl: `https://example.com/${id}/small.jpg`,
			mediumUrl: `https://example.com/${id}/medium.jpg`,
			largeUrl: `https://example.com/${id}/large.jpg`,
			attribution: '',
			dimensions: { width: 1200, height: 800 }
		}
	};
}

function createResponse(
	items: PhotoItem[],
	page: number,
	perPage: number,
	totalResults: number,
	hasMore: boolean
): PaginatedResponse<PhotoItem> {
	return {
		items,
		pagination: { page, perPage, totalResults, hasMore }
	};
}

describe('FeedController', () => {
	it('loads the initial page', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValue(createResponse([createPhoto(1), createPhoto(2)], 1, 30, 2, false));
		const controller = new FeedController({ fetchPage });

		await controller.loadInitial();

		expect(fetchPage).toHaveBeenCalledWith(
			expect.objectContaining({ page: 1, perPage: 30 }),
			expect.any(AbortSignal)
		);
		expect(controller.items.map((item) => item.id)).toEqual([1, 2]);
		expect(controller.status).toBe('success');
		expect(controller.page).toBe(1);
		expect(controller.hasMore).toBe(false);
	});

	it('appends a subsequent page', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 1, 2, true))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 2, 1, 2, false));
		const controller = new FeedController({ perPage: 1, fetchPage });

		await controller.loadInitial();
		await controller.loadMore();

		expect(controller.items.map((item) => item.id)).toEqual([1, 2]);
		expect(controller.page).toBe(2);
		expect(controller.totalResults).toBe(2);
		expect(controller.hasMore).toBe(false);
	});

	it('deduplicates concurrent requests', async () => {
		let resolveRequest!: (response: PaginatedResponse<PhotoItem>) => void;
		const fetchPage = vi.fn<PhotoPageFetcher>().mockImplementation(
			() =>
				new Promise((resolve) => {
					resolveRequest = resolve;
				})
		);
		const controller = new FeedController({ fetchPage });

		const first = controller.loadInitial();
		const second = controller.loadInitial();

		expect(fetchPage).toHaveBeenCalledTimes(1);
		resolveRequest(createResponse([createPhoto(1)], 1, 30, 1, false));
		await Promise.all([first, second]);
	});

	it('resets items and pagination when filters change', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 30, 1, false))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 1, 30, 1, false))
			.mockResolvedValueOnce(createResponse([createPhoto(3)], 1, 30, 1, false));
		const controller = new FeedController({ fetchPage });

		await controller.loadInitial();
		await controller.setFilters({ q: 'fox', qualityGrade: 'research' });

		expect(controller.items.map((item) => item.id)).toEqual([2]);
		expect(fetchPage).toHaveBeenLastCalledWith(
			expect.objectContaining({ q: 'fox', qualityGrade: 'research', page: 1 }),
			expect.any(AbortSignal)
		);

		await controller.resetFilters();
		expect(controller.filters).toEqual({});
		expect(controller.items.map((item) => item.id)).toEqual([1]);
		expect(fetchPage).toHaveBeenCalledTimes(2);
	});

	it('ignores stale requests after a filter reset', async () => {
		let resolveFirst!: (response: PaginatedResponse<PhotoItem>) => void;
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 1, 30, 1, false));
		const controller = new FeedController({ fetchPage });

		const staleRequest = controller.loadInitial();
		const resetRequest = controller.setFilters({ q: 'owl' });
		resolveFirst(createResponse([createPhoto(1)], 1, 30, 1, false));
		await staleRequest;
		await resetRequest;

		expect(controller.items.map((item) => item.id)).toEqual([2]);
	});

	it('records failures and retries the initial request', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockRejectedValueOnce(new Error('Network unavailable'))
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 30, 1, false));
		const controller = new FeedController({ fetchPage });

		await controller.loadInitial();

		expect(controller.status).toBe('error');
		expect(controller.error).toMatchObject({
			code: 'UPSTREAM_ERROR',
			message: 'Network unavailable',
			retryable: true
		});
		expect(controller.items).toEqual([]);

		await controller.retry();
		expect(controller.status).toBe('success');
		expect(controller.items.map((item) => item.id)).toEqual([1]);
	});

	it.each([
		[new DOMException('The operation was aborted.', 'AbortError'), 'UPSTREAM_TIMEOUT'],
		[new TypeError('fetch failed'), 'NETWORK_ERROR']
	])('maps rejected requests to the correct typed error', async (failure, code) => {
		const controller = new FeedController({
			fetchPage: vi.fn<PhotoPageFetcher>().mockRejectedValue(failure)
		});

		await controller.loadInitial();

		expect(controller.error).toMatchObject({ code, retryable: true });
	});

	it('preserves typed API errors from the photos proxy', async () => {
		const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(
				JSON.stringify({
					error: {
						code: 'UPSTREAM_RATE_LIMITED',
						message: 'Please retry shortly.',
						retryable: true
					}
				}),
				{ status: 429, headers: { 'Content-Type': 'application/json' } }
			)
		);
		const controller = new FeedController();

		try {
			await controller.loadInitial();
			expect(controller.error).toEqual({
				code: 'UPSTREAM_RATE_LIMITED',
				message: 'Please retry shortly.',
				retryable: true
			});
		} finally {
			fetchMock.mockRestore();
		}
	});

	it('retains explicit retry information on typed request errors', async () => {
		const controller = new FeedController({
			fetchPage: vi.fn<PhotoPageFetcher>().mockRejectedValue(
				new PhotoRequestError({
					code: 'BAD_REQUEST',
					message: 'The request is invalid.',
					retryable: false
				})
			)
		});

		await controller.loadInitial();

		expect(controller.error).toEqual({
			code: 'BAD_REQUEST',
			message: 'The request is invalid.',
			retryable: false
		});
	});

	it('retries the failed pagination request without losing loaded items', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 1, 2, true))
			.mockRejectedValueOnce(new Error('Second page unavailable'))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 2, 1, 2, false));
		const controller = new FeedController({ perPage: 1, fetchPage });

		await controller.loadInitial();
		await controller.loadMore();

		expect(controller.status).toBe('error');
		expect(controller.items.map((item) => item.id)).toEqual([1]);

		await controller.retry();
		expect(controller.status).toBe('success');
		expect(controller.items.map((item) => item.id)).toEqual([1, 2]);
	});

	it('requires an explicit retry after load-more fails', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 1, 2, true))
			.mockRejectedValueOnce(new Error('Second page unavailable'))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 2, 1, 2, false));
		const controller = new FeedController({ perPage: 1, fetchPage });

		await controller.loadInitial();
		await controller.loadMore();

		expect(controller.status).toBe('error');
		expect(controller.hasMore).toBe(true);
		expect(fetchPage).toHaveBeenCalledTimes(2);

		await controller.retry();

		expect(controller.status).toBe('success');
		expect(fetchPage).toHaveBeenCalledTimes(3);
	});

	it('aborts an active request without treating it as an application failure', async () => {
		const fetchPage = vi.fn<PhotoPageFetcher>().mockImplementation(
			(_query, signal) =>
				new Promise((resolve, reject) => {
					signal.addEventListener(
						'abort',
						() => {
							reject(new DOMException('Aborted', 'AbortError'));
						},
						{ once: true }
					);
				})
		);
		const controller = new FeedController({ fetchPage });

		const request = controller.loadInitial();
		controller.abort();
		await request;

		expect(controller.status).toBe('idle');
		expect(controller.error).toBeNull();
		expect(controller.items).toEqual([]);
	});

	it('does not start load-more when there are no more pages', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValue(createResponse([createPhoto(1)], 1, 30, 1, false));
		const controller = new FeedController({ fetchPage });

		await controller.loadInitial();
		await controller.loadMore();

		expect(fetchPage).toHaveBeenCalledTimes(1);
	});

	it('deduplicates observations when a subsequent page repeats an existing ID', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1), createPhoto(2)], 1, 2, 3, true))
			.mockResolvedValueOnce(createResponse([createPhoto(2), createPhoto(3)], 2, 2, 3, false));
		const controller = new FeedController({ perPage: 2, fetchPage });

		await controller.loadInitial();
		await controller.loadMore();

		expect(controller.items.map((item) => item.id)).toEqual([1, 2, 3]);
	});

	it('reuses cached initial pages when revisiting filters', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 30, 1, false))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 1, 30, 1, false));
		const controller = new FeedController({ fetchPage });

		await controller.setFilters({ q: 'fox' });
		await controller.resetFilters();
		await controller.setFilters({ q: 'fox' });

		expect(fetchPage).toHaveBeenCalledTimes(2);
		expect(controller.items.map((item) => item.id)).toEqual([1]);
	});

	it('shows bounded stale page-one data immediately while refreshing it', async () => {
		const originalResponse = createResponse([createPhoto(1)], 1, 30, 1, false);
		let resolveRefresh!: (response: PaginatedResponse<PhotoItem>) => void;
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(originalResponse)
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveRefresh = resolve;
					})
			);
		const controller = new FeedController({ fetchPage });
		const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000);

		await controller.loadInitial();
		clock.mockReturnValue(122_000);
		const refresh = controller.loadInitial();

		expect(controller.items.map((item) => item.id)).toEqual([1]);
		expect(controller.isStale).toBe(true);
		expect(controller.status).toBe('loading');

		resolveRefresh(createResponse([createPhoto(2)], 1, 30, 1, false));
		await refresh;

		expect(controller.items.map((item) => item.id)).toEqual([2]);
		expect(controller.isStale).toBe(false);
		expect(controller.status).toBe('success');
		clock.mockRestore();
	});

	it('keeps stale data and exposes a retryable error when revalidation fails', async () => {
		let resolveRetry!: (response: PaginatedResponse<PhotoItem>) => void;
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 30, 1, false))
			.mockRejectedValueOnce(new Error('Refresh unavailable'))
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveRetry = resolve;
					})
			);
		const controller = new FeedController({ fetchPage });
		const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000);

		await controller.loadInitial();
		clock.mockReturnValue(122_000);
		await controller.loadInitial();

		expect(controller.items.map((item) => item.id)).toEqual([1]);
		expect(controller.isStale).toBe(true);
		expect(controller.status).toBe('error');
		expect(controller.error).toMatchObject({
			code: 'UPSTREAM_ERROR',
			retryable: true
		});

		const retry = controller.retry();
		expect(controller.items.map((item) => item.id)).toEqual([1]);
		expect(controller.isStale).toBe(true);
		expect(controller.status).toBe('loading');

		resolveRetry(createResponse([createPhoto(2)], 1, 30, 1, false));
		await retry;
		expect(controller.items.map((item) => item.id)).toEqual([2]);
		expect(controller.isStale).toBe(false);
		expect(controller.status).toBe('success');
		clock.mockRestore();
	});

	it('does not serve stale data beyond the configured stale window', async () => {
		let resolveRefresh!: (response: PaginatedResponse<PhotoItem>) => void;
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 30, 1, false))
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveRefresh = resolve;
					})
			);
		const controller = new FeedController({ fetchPage });
		const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000);

		await controller.loadInitial();
		clock.mockReturnValue(722_000);
		const refresh = controller.loadInitial();

		expect(controller.items).toEqual([]);
		expect(controller.isStale).toBe(false);
		expect(controller.status).toBe('loading');

		resolveRefresh(createResponse([createPhoto(2)], 1, 30, 1, false));
		await refresh;
		clock.mockRestore();
	});

	it('reuses a cached subsequent page for the active filters', async () => {
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValueOnce(createResponse([createPhoto(1)], 1, 1, 2, true))
			.mockResolvedValueOnce(createResponse([createPhoto(2)], 2, 1, 2, false))
			.mockResolvedValueOnce(createResponse([createPhoto(3)], 1, 1, 1, false));
		const controller = new FeedController({ perPage: 1, fetchPage });

		await controller.setFilters({ q: 'fox' });
		await controller.loadMore();
		await controller.resetFilters();
		await controller.setFilters({ q: 'fox' });
		await controller.loadMore();

		expect(fetchPage).toHaveBeenCalledTimes(3);
		expect(controller.items.map((item) => item.id)).toEqual([1, 2]);
	});

	it('seeds the page cache when hydrating route-loaded initial data', async () => {
		const fetchPage = vi.fn<PhotoPageFetcher>();
		const controller = new FeedController({
			perPage: 30,
			filters: { q: 'owl' },
			fetchPage
		});

		controller.hydrate(createResponse([createPhoto(1)], 1, 30, 1, false));
		await controller.loadInitial();

		expect(fetchPage).not.toHaveBeenCalled();
		expect(controller.items.map((item) => item.id)).toEqual([1]);
		expect(controller.status).toBe('success');
	});
});
