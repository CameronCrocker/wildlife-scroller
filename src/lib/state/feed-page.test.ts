import { afterEach, describe, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import type { PaginatedResponse, PhotoItem } from '#lib/types/photos';
import type { PhotoPageFetcher } from './feed.svelte';
import { FeedPageController } from './feed-page.svelte';

const { mockGoto, pageState } = vi.hoisted(() => {
	const pageState = { activePanel: 'feed' };
	const mockGoto = vi.fn(async (url: string | URL, options: { state: object }) => {
		window.history.pushState(options.state, '', url);
	});

	return { mockGoto, pageState };
});

vi.mock('$app/navigation', () => ({ goto: mockGoto }));
vi.mock('$app/state', () => ({ page: { state: pageState } }));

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
	page = 1,
	perPage = 30,
	hasMore = false
): PaginatedResponse<PhotoItem> {
	return {
		items,
		pagination: { page, perPage, totalResults: items.length, hasMore }
	};
}

afterEach(() => {
	window.history.replaceState({}, '', '/');
	mockGoto.mockClear();
});

describe('FeedPageController', () => {
	it('does not cache the failed initial fallback and fetches again on retry', async () => {
		const fetchPage = vi.fn<PhotoPageFetcher>().mockResolvedValue(createResponse([createPhoto(5)]));
		const controller = new FeedPageController({
			initial: createResponse([]),
			filters: { qualityGrade: 'research' },
			initialError: {
				code: 'UPSTREAM_RATE_LIMITED',
				message: 'iNaturalist is busy right now. Try again shortly.',
				retryable: true
			},
			fetchPage
		});

		expect(controller.feed.status).toBe('error');
		await controller.feed.retry();

		expect(fetchPage).toHaveBeenCalledOnce();
		expect(controller.feed.items.map((photo) => photo.id)).toEqual([5]);
		// If the failed placeholder were cached, retry would return an empty page without fetching.
		expect(controller.feed.status).toBe('success');
	});

	it('applies filters to the feed and URL while preserving unrelated parameters', async () => {
		window.history.replaceState({}, '', '/?photo=3&sort=recent');
		const fetchPage = vi.fn<PhotoPageFetcher>().mockResolvedValue(createResponse([createPhoto(4)]));
		const controller = new FeedPageController({
			initial: createResponse([createPhoto(1)]),
			filters: { qualityGrade: 'research' },
			fetchPage
		});

		await controller.applyFilters('  fox  ', 'casual');

		const url = new URL(window.location.href);
		expect(url.searchParams.get('q')).toBe('fox');
		expect(url.searchParams.get('qualityGrade')).toBe('casual');
		expect(url.searchParams.get('photo')).toBe('3');
		expect(url.searchParams.get('sort')).toBe('recent');
		expect(window.history.state).toEqual(pageState);
		expect(goto).toHaveBeenCalledWith(
			expect.any(URL),
			expect.objectContaining({ shallow: true, state: page.state })
		);
		expect(controller.filters).toEqual({ q: 'fox', qualityGrade: 'casual' });
		expect(fetchPage).toHaveBeenCalledWith(
			expect.objectContaining({ q: 'fox', qualityGrade: 'casual', page: 1 }),
			expect.any(AbortSignal)
		);
		expect(controller.feed.items.map((photo) => photo.id)).toEqual([4]);
	});

	it('synchronises filter and photo state from browser history and removes its listener', async () => {
		window.history.replaceState({}, '', '/?q=owl&qualityGrade=needs_id&photo=2');
		const fetchPage = vi
			.fn<PhotoPageFetcher>()
			.mockResolvedValue(createResponse([createPhoto(1), createPhoto(2)]));
		const controller = new FeedPageController({
			initial: createResponse([createPhoto(1)]),
			filters: { qualityGrade: 'research' },
			fetchPage
		});
		const detach = controller.attachUrlSync();

		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(controller.selectedPhotoId).toBe(2);
		expect(controller.filters).toEqual({ q: 'owl', qualityGrade: 'needs_id' });
		expect(controller.feed.items.map((photo) => photo.id)).toEqual([1, 2]);

		window.history.pushState({}, '', '/?q=fox&qualityGrade=casual&photo=1');
		window.dispatchEvent(new PopStateEvent('popstate'));
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(controller.selectedPhotoId).toBe(1);
		expect(controller.filters).toEqual({ q: 'fox', qualityGrade: 'casual' });
		expect(fetchPage).toHaveBeenCalledTimes(2);

		detach();
		window.history.pushState({}, '', '/?photo=2');
		window.dispatchEvent(new PopStateEvent('popstate'));
		expect(controller.selectedPhotoId).toBe(1);
	});

	it('keeps lightbox navigation and URL selection in the controller', async () => {
		const controller = new FeedPageController({
			initial: createResponse([createPhoto(1), createPhoto(2), createPhoto(3)]),
			filters: { qualityGrade: 'research' },
			fetchPage: vi.fn<PhotoPageFetcher>()
		});

		await controller.openPhoto(2);
		await controller.nextPhoto();
		expect(controller.selectedPhotoId).toBe(3);
		expect(controller.activePhoto?.id).toBe(3);
		expect(new URL(window.location.href).searchParams.get('photo')).toBe('3');

		await controller.previousPhoto();
		expect(controller.selectedPhotoId).toBe(2);
		await controller.closePhoto();
		expect(controller.selectedPhotoId).toBeNull();
		expect(new URL(window.location.href).searchParams.has('photo')).toBe(false);
		expect(window.history.state).toEqual(pageState);
	});

	it('writes the selected view to the URL and restores it from browser history', async () => {
		window.history.replaceState({}, '', '/?q=fox&photo=2');
		const controller = new FeedPageController({
			initial: createResponse([createPhoto(1)]),
			filters: { q: 'fox', qualityGrade: 'research' },
			fetchPage: vi.fn<PhotoPageFetcher>()
		});
		const detach = controller.attachUrlSync();

		await controller.setViewMode('compact');
		expect(controller.viewMode).toBe('compact');
		expect(new URL(window.location.href).searchParams.get('view')).toBe('compact');

		window.history.pushState({}, '', '/?q=fox&view=normal');
		window.dispatchEvent(new PopStateEvent('popstate'));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(controller.viewMode).toBe('normal');

		window.history.pushState({}, '', '/?q=fox&view=compact');
		window.dispatchEvent(new PopStateEvent('popstate'));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(controller.viewMode).toBe('compact');

		await controller.setViewMode('normal');
		expect(new URL(window.location.href).searchParams.has('view')).toBe(false);
		detach();
	});

	it('shows a server-resolved photo that is outside the initial feed page', () => {
		const linkedPhoto = createPhoto(2);
		const controller = new FeedPageController({
			initial: createResponse([createPhoto(1)]),
			filters: { qualityGrade: 'research' },
			initialPhoto: linkedPhoto,
			initialSelectedPhotoId: linkedPhoto.id,
			fetchPage: vi.fn<PhotoPageFetcher>()
		});

		expect(controller.activePhoto?.id).toBe(2);
		expect(controller.activePhotoIndex).toBe(-1);
	});
});
