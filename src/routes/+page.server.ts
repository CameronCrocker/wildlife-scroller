import type { PageServerLoad } from './$types';
import {
	fetchINaturalistPhotoById,
	fetchINaturalistPhotos,
	INaturalistRequestError
} from '#lib/server/inaturalist';
import type { FeedFilters } from '#lib/state/feed.svelte';
import type { FeedViewMode } from '#lib/types/feed';
import type { PhotoItem, QualityGrade } from '#lib/types/photos';
import type { ApiError } from '#lib/types/api';

const qualityGrades = new Set<QualityGrade>(['casual', 'needs_id', 'research']);

function toLoadError(error: unknown): ApiError {
	if (error instanceof INaturalistRequestError) return error.apiError;
	return {
		code: 'UPSTREAM_ERROR',
		message: 'Unable to load wildlife observations. Please try again.',
		retryable: true
	};
}

function parsePhotoId(value: string | null): number | null {
	if (!value || !/^\d+$/.test(value)) return null;

	const id = Number(value);
	return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	const q = url.searchParams.get('q')?.trim() || undefined;
	const rawQualityGrade = url.searchParams.get('qualityGrade');
	const qualityGrade =
		rawQualityGrade && qualityGrades.has(rawQualityGrade as QualityGrade)
			? (rawQualityGrade as QualityGrade)
			: 'research';
	const selectedPhotoId = parsePhotoId(url.searchParams.get('photo'));
	const viewMode: FeedViewMode = url.searchParams.get('view') === 'compact' ? 'compact' : 'normal';
	const filters: FeedFilters = { q, qualityGrade };
	const abortController = new AbortController();
	const timeout = setTimeout(() => abortController.abort(), 10_000);
	let initial = {
		items: [] as PhotoItem[],
		pagination: { page: 1, perPage: 30, totalResults: 0, hasMore: false }
	};
	let initialError: ApiError | null = null;

	try {
		initial = await fetchINaturalistPhotos(
			{ ...filters, page: 1, perPage: 30 },
			abortController.signal
		);
	} catch (error) {
		console.error('Initial wildlife feed request failed', error);
		initialError = toLoadError(error);
	} finally {
		clearTimeout(timeout);
	}

	let initialPhoto: PhotoItem | null = null;
	let initialPhotoError: string | undefined;
	if (selectedPhotoId !== null && !initial.items.some((photo) => photo.id === selectedPhotoId)) {
		const photoAbortController = new AbortController();
		const photoTimeout = setTimeout(() => photoAbortController.abort(), 10_000);
		try {
			initialPhoto = await fetchINaturalistPhotoById(selectedPhotoId, photoAbortController.signal);
			if (!initialPhoto) {
				initialPhotoError = 'The linked observation could not be found or has no licensed photo.';
			}
		} catch (error) {
			console.error('Linked wildlife observation request failed', error);
			initialPhotoError =
				error instanceof Error && error.name === 'AbortError'
					? 'The linked observation request timed out.'
					: 'Unable to load the linked wildlife observation.';
		} finally {
			clearTimeout(photoTimeout);
		}
	}

	setHeaders({
		'Cache-Control': initialError
			? 'no-store'
			: 'public, max-age=120, s-maxage=120, stale-while-revalidate=600'
	});

	return {
		initial,
		filters,
		viewMode,
		initialError,
		initialPhoto,
		initialPhotoError,
		selectedPhotoId
	};
};
