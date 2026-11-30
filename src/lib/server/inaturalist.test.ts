import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchINaturalistPhotoById } from './inaturalist';

afterEach(() => vi.restoreAllMocks());

describe('fetchINaturalistPhotoById', () => {
	it('queries the observation ID and normalises its licensed photo', async () => {
		const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(
				JSON.stringify({
					total_results: 1,
					page: 1,
					per_page: 1,
					results: [
						{
							id: 42,
							uuid: 'observation-42',
							photos: [
								{
									id: 420,
									url: 'https://photos.example/420/medium.jpg',
									license_code: 'cc-by',
									attribution: 'A wildlife observer',
									original_dimensions: { width: 1600, height: 1200 }
								}
							]
						}
					]
				}),
				{ headers: { 'Content-Type': 'application/json' } }
			)
		);

		const photo = await fetchINaturalistPhotoById(42);

		const requestUrl = fetchMock.mock.calls[0][0];
		expect(requestUrl).toBeInstanceOf(URL);
		if (!(requestUrl instanceof URL)) throw new Error('Expected an iNaturalist URL request.');
		expect(requestUrl.searchParams.get('id')).toBe('42');
		expect(requestUrl.searchParams.get('photos')).toBe('true');
		expect(requestUrl.searchParams.get('licensed')).toBe('true');
		expect(photo).toMatchObject({
			id: 42,
			uuid: 'observation-42',
			source: {
				photoId: 420,
				licenceCode: 'cc-by',
				dimensions: { width: 1600, height: 1200 }
			}
		});
	});

	it('returns null when the observation has no licensed photo result', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(JSON.stringify({ total_results: 0, page: 1, per_page: 1, results: [] }), {
				headers: { 'Content-Type': 'application/json' }
			})
		);

		await expect(fetchINaturalistPhotoById(42)).resolves.toBeNull();
	});

	it('rejects invalid IDs without making a network request', async () => {
		const fetchMock = vi.spyOn(globalThis, 'fetch');

		await expect(fetchINaturalistPhotoById(0)).rejects.toThrow(
			'Invalid iNaturalist observation ID.'
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
