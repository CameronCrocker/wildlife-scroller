import type { FeedQuery, PaginatedResponse, PhotoItem } from '#lib/types/photos';

export type FeedStatus = 'idle' | 'loading' | 'success' | 'error';

/** Filters shared with the photos proxy, excluding pagination controls. */
export type FeedFilters = Omit<FeedQuery, 'page' | 'perPage'>;

/** Fetches one normalised photo page and accepts a request cancellation signal. */
export type PhotoPageFetcher = (
	query: FeedQuery,
	signal: AbortSignal
) => Promise<PaginatedResponse<PhotoItem>>;

/** Configuration options used when constructing a feed controller. */
export interface FeedControllerOptions {
	perPage?: number;
	filters?: FeedFilters;
	fetchPage?: PhotoPageFetcher;
}

async function fetchPhotoPage(
	query: FeedQuery,
	signal: AbortSignal
): Promise<PaginatedResponse<PhotoItem>> {
	if (typeof window === 'undefined') {
		throw new Error('Photo requests must run in a browser context.');
	}

	const url = new URL('/api/photos', window.location.origin);
	if (query.q) url.searchParams.set('q', query.q);
	if (query.taxonId) url.searchParams.set('taxonId', String(query.taxonId));
	if (query.placeId) url.searchParams.set('placeId', String(query.placeId));
	if (query.qualityGrade) url.searchParams.set('qualityGrade', query.qualityGrade);
	url.searchParams.set('page', String(query.page));
	url.searchParams.set('perPage', String(query.perPage));

	const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
	if (!response.ok) throw new Error(`Photo request failed with status ${response.status}`);
	return (await response.json()) as PaginatedResponse<PhotoItem>;
}

/** Reactive, UI-independent controller for paginated wildlife photo feed state. */
export class FeedController {
	/** Normalised photo items, kept raw to avoid deep Svelte proxy overhead. */
	items = $state.raw<PhotoItem[]>([]);
	/** Current request lifecycle state. */
	status = $state<FeedStatus>('idle');
	/** Human-readable error message for a failed request. */
	error = $state<string | null>(null);
	/** Current loaded page number. */
	page = $state(0);
	/** Number of items requested per page. */
	perPage = $state(30);
	/** Total number of upstream results reported for the active filters. */
	totalResults = $state(0);
	/** Whether another page is available for loading. */
	hasMore = $state(false);
	/** Active search and catalogue filters, excluding pagination controls. */
	filters = $state<FeedFilters>({});

	private readonly fetchPage: PhotoPageFetcher;
	private activeAbortController: AbortController | null = null;
	private requestSequence = 0;
	private inFlight: Promise<void> | null = null;
	private failedOperation: 'initial' | 'loadMore' | null = null;
	private readonly pageCache = new Map<string, PaginatedResponse<PhotoItem>>();
	private readonly inFlightPages = new Map<
		string,
		Promise<PaginatedResponse<PhotoItem>>
	>();
	private readonly cacheLimit = 100;

	/** Creates a feed controller with optional pagination, filters and fetch adapter. */
	constructor(options: FeedControllerOptions = {}) {
		this.perPage = options.perPage ?? 30;
		this.filters = options.filters ? { ...options.filters } : {};
		this.fetchPage = options.fetchPage ?? fetchPhotoPage;
	}

	/** Loads the first page of results using the current filters. */
	loadInitial = (): Promise<void> => {
		if (this.status === 'loading' && this.inFlight) return this.inFlight;

		this.abortActiveRequest();
		this.items = [];
		this.page = 0;
		this.totalResults = 0;
		this.hasMore = false;
		this.failedOperation = null;
		return this.requestPage(1, 'initial');
	};

	/** Loads the next page of results, if available. */
	loadMore = (): Promise<void> => {
		if (this.status === 'loading' && this.inFlight) return this.inFlight;
		if (!this.hasMore) return Promise.resolve();
		return this.requestPage(this.page + 1, 'loadMore');
	};

	/** Updates the active filters and reloads the first page of results. */
	setFilters = (filters: FeedFilters): Promise<void> => {
		const filtersChanged =
			(filters.q ?? undefined) !== (this.filters.q ?? undefined) ||
			(filters.taxonId ?? undefined) !== (this.filters.taxonId ?? undefined) ||
			(filters.placeId ?? undefined) !== (this.filters.placeId ?? undefined) ||
			(filters.qualityGrade ?? undefined) !== (this.filters.qualityGrade ?? undefined);
		if (filtersChanged) this.abortActiveRequest();
		this.filters = { ...filters };
		return this.loadInitial();
	};

	/** Resets the active filters to their initial state and reloads results. */
	resetFilters = (): Promise<void> => this.setFilters({});

	/** Retries the last failed request, if possible. */
	retry = (): Promise<void> => {
		if (this.failedOperation === 'loadMore') {
			return this.requestPage(this.page + 1, 'loadMore');
		}
		return this.loadInitial();
	};

	/** Aborts any ongoing request and resets the controller's state. */
	abort = (): void => {
		this.abortActiveRequest();
		this.status = 'idle';
		this.error = null;
		this.inFlight = null;
	};

	/** Seeds the controller with route-loaded initial data. */
	hydrate = (response: PaginatedResponse<PhotoItem>): void => {
		this.abortActiveRequest();
		const seenIds = new Set<number>();
		this.items = response.items.filter((photo) => {
			if (seenIds.has(photo.id)) return false;
			seenIds.add(photo.id);
			return true;
		});
		this.page = response.pagination.page;
		this.perPage = response.pagination.perPage;
		this.cachePage(this.createQuery(response.pagination.page), response);
		this.totalResults = response.pagination.totalResults;
		this.hasMore = response.pagination.hasMore;
		this.status = 'success';
		this.error = null;
		this.failedOperation = null;
	};

	private abortActiveRequest = (): void => {
		this.requestSequence += 1;
		this.activeAbortController?.abort();
		this.activeAbortController = null;
		this.inFlight = null;
	};

	private requestPage = (page: number, operation: 'initial' | 'loadMore'): Promise<void> => {
		this.abortActiveRequest();
		const sequence = ++this.requestSequence;
		this.status = 'loading';
		this.error = null;

		const query = this.createQuery(page);
		const cacheKey = this.createCacheKey(query);
		const cachedResponse = this.getCachedPage(cacheKey);
		if (cachedResponse) {
			this.applyResponse(cachedResponse, operation);
			return Promise.resolve();
		}

		const existingRequest = this.inFlightPages.get(cacheKey);
		const abortController = existingRequest ? null : new AbortController();
		if (abortController) this.activeAbortController = abortController;

		const rawRequest =
			existingRequest ??
			this.fetchPage(query, abortController?.signal as AbortSignal).then((response) => {
				this.cachePage(query, response);
				return response;
			});

		if (!existingRequest) {
			this.inFlightPages.set(cacheKey, rawRequest);
			void rawRequest.then(
				() => this.deleteInFlightPage(cacheKey, rawRequest),
				() => this.deleteInFlightPage(cacheKey, rawRequest)
			);
		}

		const request = rawRequest
			.then((response) => {
				if (sequence !== this.requestSequence) return;

				this.applyResponse(response, operation);
			})
			.catch((caughtError: unknown) => {
				if (sequence !== this.requestSequence) return;

				this.status = 'error';
				this.error =
					caughtError instanceof Error
						? caughtError.message
						: 'Unable to retrieve wildlife observations.';
				this.failedOperation = operation;
			})
			.finally(() => {
				if (sequence === this.requestSequence) {
					this.activeAbortController = null;
					this.inFlight = null;
				}
			});

		this.inFlight = request;
		return request;
	};

	private createQuery = (page: number): FeedQuery => ({
		...this.filters,
		page,
		perPage: this.perPage
	});

	private createCacheKey = (query: FeedQuery): string =>
		JSON.stringify([
			query.q ?? null,
			query.taxonId ?? null,
			query.placeId ?? null,
			query.qualityGrade ?? null,
			query.page,
			query.perPage
		]);

	private cachePage = (query: FeedQuery, response: PaginatedResponse<PhotoItem>): void => {
		const cacheKey = this.createCacheKey(query);
		this.pageCache.delete(cacheKey);
		this.pageCache.set(cacheKey, response);
		while (this.pageCache.size > this.cacheLimit) {
			const oldestKey = this.pageCache.keys().next().value as string | undefined;
			if (oldestKey === undefined) break;
			this.pageCache.delete(oldestKey);
		}
	};

	private getCachedPage = (cacheKey: string): PaginatedResponse<PhotoItem> | undefined => {
		const cached = this.pageCache.get(cacheKey);
		if (!cached) return undefined;
		this.pageCache.delete(cacheKey);
		this.pageCache.set(cacheKey, cached);
		return cached;
	};

	private deleteInFlightPage = (
		cacheKey: string,
		request: Promise<PaginatedResponse<PhotoItem>>
	): void => {
		if (this.inFlightPages.get(cacheKey) === request) this.inFlightPages.delete(cacheKey);
	};

	private applyResponse = (
		response: PaginatedResponse<PhotoItem>,
		operation: 'initial' | 'loadMore'
	): void => {
		const baseItems = operation === 'initial' ? [] : this.items;
		const seenIds = new Set(baseItems.map((photo) => photo.id));
		const uniqueResponseItems = response.items.filter((photo) => {
			if (seenIds.has(photo.id)) return false;
			seenIds.add(photo.id);
			return true;
		});
		this.items =
			operation === 'initial'
				? [...uniqueResponseItems]
				: [...baseItems, ...uniqueResponseItems];
		this.page = response.pagination.page;
		this.perPage = response.pagination.perPage;
		this.totalResults = response.pagination.totalResults;
		this.hasMore = response.pagination.hasMore;
		this.status = 'success';
		this.error = null;
		this.failedOperation = null;
	};
}
