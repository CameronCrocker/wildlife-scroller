import type { PageServerLoad } from './$types';
import { fetchINaturalistPhotos } from '#lib/server/inaturalist';
import type { FeedFilters } from '#lib/state/feed.svelte';
import type { QualityGrade } from '#lib/types/photos';

const qualityGrades = new Set<QualityGrade>(['casual', 'needs_id', 'research']);

export const load: PageServerLoad = async ({ url }) => {
	const q = url.searchParams.get('q')?.trim() || undefined;
	const rawQualityGrade = url.searchParams.get('qualityGrade');
	const qualityGrade =
		rawQualityGrade && qualityGrades.has(rawQualityGrade as QualityGrade)
			? (rawQualityGrade as QualityGrade)
			: 'research';
	const filters: FeedFilters = { q, qualityGrade };
	const abortController = new AbortController();
	const timeout = setTimeout(() => abortController.abort(), 10_000);

	try {
		const initial = await fetchINaturalistPhotos(
			{ ...filters, page: 1, perPage: 30 },
			abortController.signal
		);
		return { initial, filters };
	} catch (error) {
		console.error('Initial wildlife feed request failed', error);
		return {
			initial: {
				items: [],
				pagination: { page: 1, perPage: 30, totalResults: 0, hasMore: false }
			},
			filters,
			initialError: 'Unable to load wildlife observations.'
		};
	} finally {
		clearTimeout(timeout);
	}
};
