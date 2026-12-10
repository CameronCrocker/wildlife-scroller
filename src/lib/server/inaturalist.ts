import type {
	FeedQuery,
	PaginatedResponse,
	PhotoDimensions,
	PhotoItem,
	PhotoSource
} from '#lib/types/photos';
import type { ApiError, ApiErrorCode } from '#lib/types/api';

interface INaturalistPhoto {
	id: number;
	url?: string | null;
	original_url?: string | null;
	square_url?: string | null;
	small_url?: string | null;
	medium_url?: string | null;
	large_url?: string | null;
	license_code?: string | null;
	attribution?: string | null;
	original_dimensions?: Partial<PhotoDimensions> | null;
}

interface INaturalistTaxon {
	name?: string | null;
	preferred_common_name?: string | null;
	iconic_taxon_name?: string | null;
}

interface INaturalistObservation {
	id: number;
	uuid?: string | null;
	observed_at?: string | null;
	description?: string | null;
	place_guess?: string | null;
	latitude?: number | string | null;
	longitude?: number | string | null;
	taxon?: INaturalistTaxon | null;
	user?: {
		name?: string | null;
		login?: string | null;
	} | null;
	photos: INaturalistPhoto[];
}

interface INaturalistResponse {
	total_results: number;
	page: number;
	per_page: number;
	results: INaturalistObservation[];
}

const API_URL = 'https://api.inaturalist.org/v1/observations';
const PHOTO_CDN_URL = 'https://inaturalist-open-data.s3.amazonaws.com';

export class INaturalistRequestError extends Error {
	readonly apiError: ApiError;
	readonly status: number;

	constructor(apiError: ApiError, status: number) {
		super(apiError.message);
		this.name = 'INaturalistRequestError';
		this.apiError = apiError;
		this.status = status;
	}
}

function requestError(
	code: ApiErrorCode,
	message: string,
	retryable: boolean,
	status: number
): INaturalistRequestError {
	return new INaturalistRequestError({ code, message, retryable }, status);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
	return value === undefined || value === null || typeof value === 'string';
}

function isOptionalNumber(value: unknown): boolean {
	if (value === undefined || value === null) return true;
	if (typeof value === 'number') return Number.isFinite(value);
	return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function isOptionalPositiveNumber(value: unknown): boolean {
	if (value === undefined || value === null) return true;
	return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isValidPhoto(value: unknown): value is INaturalistPhoto {
	if (
		!isRecord(value) ||
		typeof value.id !== 'number' ||
		!Number.isSafeInteger(value.id) ||
		value.id < 1
	) {
		return false;
	}

	const stringFields = [
		'url',
		'original_url',
		'square_url',
		'small_url',
		'medium_url',
		'large_url',
		'license_code',
		'attribution'
	];
	if (!stringFields.every((field) => isOptionalString(value[field]))) return false;

	const hasImageUrl = [
		value.url,
		value.original_url,
		value.square_url,
		value.small_url,
		value.medium_url,
		value.large_url
	].some((url) => typeof url === 'string' && url.trim() !== '');
	if (!hasImageUrl) return false;

	const dimensions = value.original_dimensions;
	return (
		dimensions === undefined ||
		dimensions === null ||
		(isRecord(dimensions) &&
			isOptionalPositiveNumber(dimensions.width) &&
			isOptionalPositiveNumber(dimensions.height))
	);
}

function isValidTaxon(value: unknown): boolean {
	return (
		value === undefined ||
		value === null ||
		(isRecord(value) &&
			['name', 'preferred_common_name', 'iconic_taxon_name'].every((field) =>
				isOptionalString(value[field])
			))
	);
}

function isValidUser(value: unknown): boolean {
	return (
		value === undefined ||
		value === null ||
		(isRecord(value) && ['name', 'login'].every((field) => isOptionalString(value[field])))
	);
}

function isValidObservation(value: unknown): value is INaturalistObservation {
	if (
		!isRecord(value) ||
		typeof value.id !== 'number' ||
		!Number.isSafeInteger(value.id) ||
		value.id < 1
	) {
		return false;
	}

	return (
		['uuid', 'observed_at', 'description', 'place_guess'].every((field) =>
			isOptionalString(value[field])
		) &&
		isOptionalNumber(value.latitude) &&
		isOptionalNumber(value.longitude) &&
		isValidTaxon(value.taxon) &&
		isValidUser(value.user) &&
		Array.isArray(value.photos) &&
		value.photos.length > 0 &&
		value.photos.every(isValidPhoto)
	);
}

function isValidResponse(value: unknown): value is INaturalistResponse {
	return (
		isRecord(value) &&
		typeof value.total_results === 'number' &&
		Number.isSafeInteger(value.total_results) &&
		value.total_results >= 0 &&
		typeof value.page === 'number' &&
		Number.isSafeInteger(value.page) &&
		value.page > 0 &&
		typeof value.per_page === 'number' &&
		Number.isSafeInteger(value.per_page) &&
		value.per_page > 0 &&
		Array.isArray(value.results) &&
		value.results.every(isValidObservation)
	);
}

async function fetchObservations(url: URL, signal?: AbortSignal): Promise<INaturalistResponse> {
	let response: Response;
	try {
		response = await fetch(url, {
			signal,
			headers: {
				Accept: 'application/json',
				'User-Agent': 'WildlifeScroller/1.0 (SvelteKit portfolio application)'
			},
			cache: 'no-store'
		});
	} catch (error) {
		if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
			throw requestError('UPSTREAM_TIMEOUT', 'The iNaturalist request timed out.', true, 504);
		}
		throw requestError(
			'NETWORK_ERROR',
			'Could not connect to iNaturalist. Please try again.',
			true,
			502
		);
	}

	if (!response.ok) {
		if (response.status === 408 || response.status === 504) {
			throw requestError('UPSTREAM_TIMEOUT', 'The iNaturalist request timed out.', true, 504);
		}
		if (response.status === 429) {
			throw requestError(
				'UPSTREAM_RATE_LIMITED',
				'iNaturalist is receiving too many requests. Please try again shortly.',
				true,
				429
			);
		}
		if (response.status >= 500) {
			throw requestError(
				'UPSTREAM_UNAVAILABLE',
				'iNaturalist is temporarily unavailable. Please try again.',
				true,
				503
			);
		}
		throw requestError(
			'UPSTREAM_ERROR',
			'iNaturalist could not fulfil the photo request.',
			false,
			502
		);
	}

	let payload: unknown;
	try {
		payload = await response.json();
	} catch {
		throw requestError(
			'UPSTREAM_INVALID_RESPONSE',
			'iNaturalist returned an unreadable response. Please try again.',
			true,
			502
		);
	}

	if (!isValidResponse(payload)) {
		throw requestError(
			'UPSTREAM_INVALID_RESPONSE',
			'iNaturalist returned an invalid response. Please try again.',
			true,
			502
		);
	}

	return payload as INaturalistResponse;
}

function absolutePhotoUrl(url: string | null | undefined): string | null {
	if (!url) return null;
	if (url.startsWith('http://') || url.startsWith('https://')) return url;
	if (url.startsWith('//')) return `https:${url}`;
	return url.startsWith('/') ? `${PHOTO_CDN_URL}${url}` : `${PHOTO_CDN_URL}/${url}`;
}

function derivedPhotoUrl(
	url: string | null,
	size: 'square' | 'small' | 'medium' | 'large' | 'original'
): string {
	if (!url) return '';
	return url.replace(
		/\/(square|small|medium|large|original)\.(avif|gif|jpe?g|png|webp)$/i,
		`/${size}.$2`
	);
}

function optionalNumber(value: number | string | null | undefined): number | null {
	if (typeof value === 'number') return Number.isFinite(value) ? value : null;
	if (typeof value === 'string' && value.trim()) {
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}
	return null;
}

function normalisePhoto(photo: INaturalistPhoto): PhotoSource | null {
	const photoId = photo.id;
	if (!Number.isFinite(photoId)) return null;

	const canonicalUrl = absolutePhotoUrl(photo.url);
	const squareUrl = absolutePhotoUrl(photo.square_url) ?? derivedPhotoUrl(canonicalUrl, 'square');
	const smallUrl = absolutePhotoUrl(photo.small_url) ?? derivedPhotoUrl(canonicalUrl, 'small');
	const mediumUrl = absolutePhotoUrl(photo.medium_url) ?? derivedPhotoUrl(canonicalUrl, 'medium');
	const largeUrl = absolutePhotoUrl(photo.large_url) ?? derivedPhotoUrl(canonicalUrl, 'large');
	const originalUrl =
		absolutePhotoUrl(photo.original_url) ??
		derivedPhotoUrl(canonicalUrl, 'original') ??
		canonicalUrl;

	if (!squareUrl || !smallUrl || !mediumUrl || !largeUrl || !originalUrl) return null;

	const rawWidth = photo.original_dimensions?.width;
	const rawHeight = photo.original_dimensions?.height;
	const width = typeof rawWidth === 'number' && rawWidth > 0 ? rawWidth : null;
	const height = typeof rawHeight === 'number' && rawHeight > 0 ? rawHeight : null;

	return {
		photoId,
		licenceCode: photo.license_code ?? null,
		originalUrl,
		squareUrl,
		smallUrl,
		mediumUrl,
		largeUrl,
		attribution: photo.attribution ?? '',
		dimensions: width && height ? { width, height } : null
	};
}

function normaliseObservation(observation: INaturalistObservation): PhotoItem | null {
	const sourcePhoto = observation.photos
		.map(normalisePhoto)
		.find((photo): photo is PhotoSource => photo !== null);
	if (!sourcePhoto) return null;

	const speciesName = observation.taxon?.name?.trim() || null;
	const commonName = observation.taxon?.preferred_common_name?.trim() || null;
	const iconicTaxonName = observation.taxon?.iconic_taxon_name?.trim() || null;
	const title = commonName ?? speciesName ?? iconicTaxonName ?? 'Wildlife observation';
	const alt = speciesName && speciesName !== title ? `${title} — ${speciesName}` : title;

	return {
		id: observation.id,
		uuid: observation.uuid ?? String(observation.id),
		photoId: sourcePhoto.photoId,
		observedAt: observation.observed_at ?? null,
		title,
		alt,
		description: observation.description?.trim() || null,
		locationName: observation.place_guess?.trim() || null,
		latitude: optionalNumber(observation.latitude),
		longitude: optionalNumber(observation.longitude),
		speciesName,
		commonName,
		iconicTaxonName,
		observerName: observation.user?.name?.trim() || null,
		observerLogin: observation.user?.login?.trim() || null,
		sourceUrl: `https://www.inaturalist.org/observations/${observation.id}`,
		source: sourcePhoto
	};
}

export async function fetchINaturalistPhotos(
	query: FeedQuery,
	signal?: AbortSignal
): Promise<PaginatedResponse<PhotoItem>> {
	const upstream = new URL(API_URL);
	upstream.searchParams.set('photos', 'true');
	upstream.searchParams.set('licensed', 'true');
	upstream.searchParams.set('page', String(query.page));
	upstream.searchParams.set('per_page', String(query.perPage));
	upstream.searchParams.set('order_by', 'created_at');
	upstream.searchParams.set('order', 'desc');

	if (query.q) upstream.searchParams.set('taxon_name', query.q);
	if (query.taxonId) upstream.searchParams.set('taxon_id', String(query.taxonId));
	if (query.placeId) upstream.searchParams.set('place_id', String(query.placeId));
	if (query.qualityGrade) upstream.searchParams.set('quality_grade', query.qualityGrade);

	const payload = await fetchObservations(upstream, signal);
	const items = payload.results
		.map(normaliseObservation)
		.filter((item): item is PhotoItem => item !== null);
	const totalResults = payload.total_results;
	const page = payload.page;

	return {
		items,
		pagination: {
			page,
			perPage: query.perPage,
			totalResults,
			hasMore: (page - 1) * query.perPage + items.length < totalResults
		}
	};
}

export async function fetchINaturalistPhotoById(
	observationId: number,
	signal?: AbortSignal
): Promise<PhotoItem | null> {
	if (!Number.isSafeInteger(observationId) || observationId < 1) {
		throw new Error('Invalid iNaturalist observation ID.');
	}

	const upstream = new URL(API_URL);
	upstream.searchParams.set('id', String(observationId));
	upstream.searchParams.set('photos', 'true');
	upstream.searchParams.set('licensed', 'true');
	upstream.searchParams.set('page', '1');
	upstream.searchParams.set('per_page', '1');

	const payload = await fetchObservations(upstream, signal);
	const observation = payload.results.find((result) => result.id === observationId);
	return observation ? normaliseObservation(observation) : null;
}
