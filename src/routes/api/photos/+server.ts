import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { fetchINaturalistPhotos } from '#lib/server/inaturalist';
import type { ApiErrorResponse } from '#lib/types/api';
import type { FeedQuery, QualityGrade } from '#lib/types/photos';

const qualityGrades = new Set<QualityGrade>(['casual', 'needs_id', 'research']);

function parsePositiveInteger(value: string | null, fallback: number, maximum?: number): number {
	if (value === null || value === '') return fallback;
	if (!/^\d+$/.test(value)) throw new Error('INVALID_INTEGER');

	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed < 1) throw new Error('INVALID_INTEGER');
	if (maximum !== undefined && parsed > maximum) throw new Error('INTEGER_TOO_LARGE');
	return parsed;
}

function apiError(
	status: number,
	code: 'BAD_REQUEST' | 'UPSTREAM_TIMEOUT' | 'UPSTREAM_ERROR',
	message: string
) {
	const body: ApiErrorResponse = { error: { code, message } };
	return json(body, {
		status,
		headers: {
			'Cache-Control': 'no-store'
		}
	});
}

export const GET: RequestHandler = async ({ url }) => {
	try {
		const page = parsePositiveInteger(url.searchParams.get('page'), 1);
		const perPage = parsePositiveInteger(url.searchParams.get('perPage'), 30, 100);
		const taxonIdValue = url.searchParams.get('taxonId');
		const placeIdValue = url.searchParams.get('placeId');
		const taxonId = taxonIdValue ? parsePositiveInteger(taxonIdValue, 1) : undefined;
		const placeId = placeIdValue ? parsePositiveInteger(placeIdValue, 1) : undefined;

		const rawQualityGrade = url.searchParams.get('qualityGrade');
		const qualityGrade = rawQualityGrade === null ? 'research' : (rawQualityGrade as QualityGrade);
		if (!qualityGrades.has(qualityGrade)) throw new Error('INVALID_QUALITY_GRADE');

		const rawQuery = url.searchParams.get('q')?.trim();
		if (rawQuery && rawQuery.length > 100) throw new Error('QUERY_TOO_LONG');

		const query: FeedQuery = {
			q: rawQuery || undefined,
			taxonId,
			placeId,
			qualityGrade,
			page,
			perPage
		};

		const abortController = new AbortController();
		const timeout = setTimeout(() => abortController.abort(), 10_000);

		try {
			const response = await fetchINaturalistPhotos(query, abortController.signal);
			return json(response, {
				headers: {
					'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600'
				}
			});
		} finally {
			clearTimeout(timeout);
		}
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			return apiError(504, 'UPSTREAM_TIMEOUT', 'The iNaturalist request timed out.');
		}

		if (error instanceof Error) {
			if (
				error.message === 'INVALID_INTEGER' ||
				error.message === 'INTEGER_TOO_LARGE' ||
				error.message === 'INVALID_QUALITY_GRADE' ||
				error.message === 'QUERY_TOO_LONG'
			) {
				return apiError(400, 'BAD_REQUEST', 'One or more query parameters are invalid.');
			}
		}

		console.error('iNaturalist proxy failure', error);
		return apiError(502, 'UPSTREAM_ERROR', 'Unable to retrieve wildlife observations.');
	}
};
