import type {
	FeedQuery,
	PaginatedResponse,
	PhotoDimensions,
	PhotoItem,
	PhotoSource
} from '#lib/types/photos';

interface INaturalistPhoto {
	id: number;
	url?: string;
	original_url?: string;
	square_url?: string;
	small_url?: string;
	medium_url?: string;
	large_url?: string;
	license_code?: string | null;
	attribution?: string;
	original_dimensions?: Partial<PhotoDimensions> | null;
}

interface INaturalistTaxon {
	name?: string;
	preferred_common_name?: string;
	iconic_taxon_name?: string;
}

interface INaturalistObservation {
	id: number;
	uuid?: string;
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
	photos?: INaturalistPhoto[];
}

interface INaturalistResponse {
	total_results: number;
	page: number;
	per_page: number;
	results: INaturalistObservation[];
}

const API_URL = 'https://api.inaturalist.org/v1/observations';
const PHOTO_CDN_URL = 'https://inaturalist-open-data.s3.amazonaws.com';

function absolutePhotoUrl(url: string | undefined): string | null {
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
		?.map(normalisePhoto)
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

	if (query.q) upstream.searchParams.set('q', query.q);
	if (query.taxonId) upstream.searchParams.set('taxon_id', String(query.taxonId));
	if (query.placeId) upstream.searchParams.set('place_id', String(query.placeId));
	if (query.qualityGrade) upstream.searchParams.set('quality_grade', query.qualityGrade);

	const response = await fetch(upstream, {
		signal,
		headers: {
			Accept: 'application/json',
			'User-Agent': 'WildlifeScroller/1.0 (SvelteKit portfolio application)'
		},
		cache: 'no-store'
	});

	if (!response.ok) {
		throw new Error(`iNaturalist request failed with status ${response.status}`);
	}

	const payload = (await response.json()) as INaturalistResponse;
	const items = payload.results
		.map(normaliseObservation)
		.filter((item): item is PhotoItem => item !== null);
	const totalResults = Number.isFinite(payload.total_results) ? payload.total_results : 0;
	const page = Number.isFinite(payload.page) ? payload.page : query.page;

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

	const response = await fetch(upstream, {
		signal,
		headers: {
			Accept: 'application/json',
			'User-Agent': 'WildlifeScroller/1.0 (SvelteKit portfolio application)'
		},
		cache: 'no-store'
	});

	if (!response.ok) {
		throw new Error(`iNaturalist request failed with status ${response.status}`);
	}

	const payload = (await response.json()) as INaturalistResponse;
	const observation = payload.results.find((result) => result.id === observationId);
	return observation ? normaliseObservation(observation) : null;
}
