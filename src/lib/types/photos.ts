export type QualityGrade = 'casual' | 'needs_id' | 'research';

export interface FeedQuery {
	q?: string;
	taxonId?: number;
	placeId?: number;
	qualityGrade?: QualityGrade;
	page: number;
	perPage: number;
}

export interface PhotoDimensions {
	width: number;
	height: number;
}

export interface PhotoSource {
	photoId: number;
	licenceCode: string | null;
	originalUrl: string;
	squareUrl: string;
	smallUrl: string;
	mediumUrl: string;
	largeUrl: string;
	attribution: string;
	dimensions: PhotoDimensions | null;
}

export interface PhotoItem {
	id: number;
	uuid: string;
	photoId: number;
	observedAt: string | null;
	title: string;
	alt: string;
	description: string | null;
	locationName: string | null;
	latitude: number | null;
	longitude: number | null;
	speciesName: string | null;
	commonName: string | null;
	iconicTaxonName: string | null;
	observerName: string | null;
	observerLogin: string | null;
	sourceUrl: string;
	source: PhotoSource;
}

export interface PaginationMeta {
	page: number;
	perPage: number;
	totalResults: number;
	hasMore: boolean;
}

export interface PaginatedResponse<T> {
	items: T[];
	pagination: PaginationMeta;
}
