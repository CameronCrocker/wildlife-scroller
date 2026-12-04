import { goto } from '$app/navigation';
import { page } from '$app/state';
import { FeedController, type FeedControllerOptions, type FeedFilters } from './feed.svelte';
import type { FeedViewMode } from '#lib/types/feed';
import type { PaginatedResponse, PhotoItem, QualityGrade } from '#lib/types/photos';
import type { ApiError } from '#lib/types/api';

export interface FeedPageControllerOptions {
	initial: PaginatedResponse<PhotoItem>;
	filters: FeedFilters;
	initialViewMode?: FeedViewMode;
	initialPhoto?: PhotoItem | null;
	initialSelectedPhotoId?: number | null;
	initialError?: ApiError | null;
	fetchPage?: FeedControllerOptions['fetchPage'];
}

const qualityGrades = new Set<QualityGrade>(['casual', 'needs_id', 'research']);

/** Coordinates URL state, feed filters and the selected lightbox photo for one route instance. */
export class FeedPageController {
	readonly feed: FeedController;
	viewMode = $state<FeedViewMode>('normal');
	selectedPhotoId = $state<number | null>(null);
	private readonly initialPhoto: PhotoItem | null;

	constructor(options: FeedPageControllerOptions) {
		this.feed = new FeedController({
			perPage: options.initial.pagination.perPage,
			filters: options.filters,
			fetchPage: options.fetchPage
		});
		this.viewMode = options.initialViewMode ?? 'normal';
		this.selectedPhotoId = options.initialSelectedPhotoId ?? null;
		this.initialPhoto = options.initialPhoto ?? null;

		if (options.initialError) {
			this.feed.status = 'error';
			this.feed.error = options.initialError;
		} else {
			this.feed.hydrate(options.initial);
		}
	}

	get filters(): FeedFilters {
		return this.feed.filters;
	}

	get activePhotoIndex(): number {
		return this.selectedPhotoId === null
			? -1
			: this.feed.items.findIndex((photo) => photo.id === this.selectedPhotoId);
	}

	get activePhoto(): PhotoItem | null {
		const index = this.activePhotoIndex;
		if (index >= 0) return this.feed.items[index];
		return this.initialPhoto?.id === this.selectedPhotoId ? this.initialPhoto : null;
	}

	/** Applies filters and pushes their shareable state into the current URL. */
	applyFilters = async (query: string, qualityGrade: QualityGrade): Promise<void> => {
		const filters = { ...this.filters, q: query.trim() || undefined, qualityGrade };
		await this.writeFiltersToUrl(filters);
		await this.feed.setFilters(filters);
	};

	setViewMode = async (viewMode: FeedViewMode): Promise<void> => {
		if (viewMode === this.viewMode) return;

		this.viewMode = viewMode;
		await this.writeViewModeToUrl(viewMode);
	};

	/** Reads URL state and applies browser back/forward changes to the feed. */
	syncFromUrl = (): Promise<void> => {
		if (typeof window === 'undefined') return Promise.resolve();

		const url = new URL(window.location.href);
		const query = url.searchParams.get('q')?.trim() || undefined;
		const rawQualityGrade = url.searchParams.get('qualityGrade');
		const qualityGrade =
			rawQualityGrade && qualityGrades.has(rawQualityGrade as QualityGrade)
				? (rawQualityGrade as QualityGrade)
				: 'research';
		const photoParam = url.searchParams.get('photo');
		const photoId = photoParam && /^\d+$/.test(photoParam) ? Number(photoParam) : null;
		this.viewMode = url.searchParams.get('view') === 'compact' ? 'compact' : 'normal';
		this.selectedPhotoId = photoId;

		if (query === this.filters.q && qualityGrade === (this.filters.qualityGrade ?? 'research')) {
			return Promise.resolve();
		}

		return this.feed.setFilters({ ...this.filters, q: query, qualityGrade });
	};

	/** Installs URL synchronisation for this route instance and returns its cleanup. */
	attachUrlSync = (): (() => void) => {
		if (typeof window === 'undefined') return () => {};

		const handlePopState = () => {
			void this.syncFromUrl();
		};
		void this.syncFromUrl();
		window.addEventListener('popstate', handlePopState);
		return () => window.removeEventListener('popstate', handlePopState);
	};

	openPhoto = (photoId: number): Promise<void> => this.writePhotoToUrl(photoId);

	closePhoto = (): Promise<void> => this.writePhotoToUrl(null);

	previousPhoto = (): Promise<void> => {
		if (this.activePhotoIndex > 0) {
			return this.writePhotoToUrl(this.feed.items[this.activePhotoIndex - 1].id);
		}
		return Promise.resolve();
	};

	nextPhoto = (): Promise<void> => {
		if (this.activePhotoIndex >= 0 && this.activePhotoIndex < this.feed.items.length - 1) {
			return this.writePhotoToUrl(this.feed.items[this.activePhotoIndex + 1].id);
		}
		return Promise.resolve();
	};

	private writeFiltersToUrl = async (filters: FeedFilters): Promise<void> => {
		if (typeof window === 'undefined') return;

		const url = new URL(window.location.href);
		if (filters.q) url.searchParams.set('q', filters.q);
		else url.searchParams.delete('q');
		url.searchParams.set('qualityGrade', filters.qualityGrade ?? 'research');
		await this.navigateToUrl(url);
	};

	private writePhotoToUrl = async (photoId: number | null): Promise<void> => {
		if (typeof window === 'undefined') return;

		const url = new URL(window.location.href);
		if (photoId === null) url.searchParams.delete('photo');
		else url.searchParams.set('photo', String(photoId));
		this.selectedPhotoId = photoId;
		await this.navigateToUrl(url);
	};

	private writeViewModeToUrl = (viewMode: FeedViewMode): Promise<void> => {
		if (typeof window === 'undefined') return Promise.resolve();

		const url = new URL(window.location.href);
		if (viewMode === 'compact') url.searchParams.set('view', 'compact');
		else url.searchParams.delete('view');
		return this.navigateToUrl(url);
	};

	private navigateToUrl = (url: URL): Promise<void> => {
		if (typeof window === 'undefined') return Promise.resolve();
		return goto(url, { shallow: true, state: page.state });
	};
}
