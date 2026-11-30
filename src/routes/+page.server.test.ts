import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INaturalistRequestError } from '#lib/server/inaturalist';
import type { PaginatedResponse, PhotoItem } from '#lib/types/photos';
import { load } from './+page.server';

const { fetchPhotos, fetchPhotoById } = vi.hoisted(() => ({
	fetchPhotos: vi.fn(),
	fetchPhotoById: vi.fn()
}));

vi.mock('#lib/server/inaturalist', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/server/inaturalist')>()),
	fetchINaturalistPhotos: fetchPhotos,
	fetchINaturalistPhotoById: fetchPhotoById
}));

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

function createResponse(items: PhotoItem[]): PaginatedResponse<PhotoItem> {
	return {
		items,
		pagination: { page: 1, perPage: 30, totalResults: items.length, hasMore: false }
	};
}

beforeEach(() => {
	fetchPhotos.mockReset().mockResolvedValue(createResponse([createPhoto(1)]));
	fetchPhotoById.mockReset();
});

afterEach(() => vi.restoreAllMocks());

describe('home page load', () => {
	it('loads a linked photo by ID when it is outside the first feed page', async () => {
		const linkedPhoto = createPhoto(999);
		fetchPhotoById.mockResolvedValue(linkedPhoto);

		const data = await load({
			url: new URL('https://wildlife.example/?q=fox&photo=999')
		} as Parameters<typeof load>[0]);
		if (!data) throw new Error('Expected the page loader to return data.');

		expect(fetchPhotoById).toHaveBeenCalledWith(999, expect.any(AbortSignal));
		expect(data.selectedPhotoId).toBe(999);
		expect(data.initialPhoto).toEqual(linkedPhoto);
		expect(data.initialPhotoError).toBeUndefined();
	});

	it('does not request the linked photo separately when it is already on page one', async () => {
		fetchPhotos.mockResolvedValue(createResponse([createPhoto(999)]));

		const data = await load({
			url: new URL('https://wildlife.example/?photo=999')
		} as Parameters<typeof load>[0]);
		if (!data) throw new Error('Expected the page loader to return data.');

		expect(fetchPhotoById).not.toHaveBeenCalled();
		expect(data.selectedPhotoId).toBe(999);
		expect(data.initialPhoto).toBeNull();
	});

	it('ignores malformed photo IDs', async () => {
		const data = await load({
			url: new URL('https://wildlife.example/?photo=0')
		} as Parameters<typeof load>[0]);
		if (!data) throw new Error('Expected the page loader to return data.');

		expect(fetchPhotoById).not.toHaveBeenCalled();
		expect(data.selectedPhotoId).toBeNull();
	});

	it('reports a linked-photo lookup failure without losing the feed', async () => {
		fetchPhotoById.mockRejectedValue(new Error('Upstream unavailable'));
		vi.spyOn(console, 'error').mockImplementation(() => {});

		const data = await load({
			url: new URL('https://wildlife.example/?photo=999')
		} as Parameters<typeof load>[0]);
		if (!data) throw new Error('Expected the page loader to return data.');

		expect(data.initial.items.map((photo: PhotoItem) => photo.id)).toEqual([1]);
		expect(data.initialPhoto).toBeNull();
		expect(data.initialPhotoError).toBe('Unable to load the linked wildlife observation.');
	});

	it('preserves typed retryable upstream errors in route data', async () => {
		fetchPhotos.mockRejectedValue(
			new INaturalistRequestError(
				{
					code: 'UPSTREAM_RATE_LIMITED',
					message: 'iNaturalist is receiving too many requests.',
					retryable: true
				},
				429
			)
		);
		vi.spyOn(console, 'error').mockImplementation(() => {});

		const data = await load({
			url: new URL('https://wildlife.example/')
		} as Parameters<typeof load>[0]);
		if (!data) throw new Error('Expected the page loader to return data.');

		expect(data.initialError).toEqual({
			code: 'UPSTREAM_RATE_LIMITED',
			message: 'iNaturalist is receiving too many requests.',
			retryable: true
		});
	});
});
