import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	fetchINaturalistPhotoById,
	fetchINaturalistPhotos,
	INaturalistRequestError
} from './inaturalist';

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

	describe('fetchINaturalistPhotos error mapping', () => {
		const query = { page: 1, perPage: 30, qualityGrade: 'research' as const };

		it('limits text searches to taxon names', async () => {
			const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
				new Response(JSON.stringify({ total_results: 0, page: 1, per_page: 30, results: [] }), {
					headers: { 'Content-Type': 'application/json' }
				})
			);

			await fetchINaturalistPhotos({ ...query, q: 'red fox' });

			const requestUrl = fetchMock.mock.calls[0][0];
			expect(requestUrl).toBeInstanceOf(URL);
			if (!(requestUrl instanceof URL)) throw new Error('Expected an iNaturalist URL request.');
			expect(requestUrl.searchParams.get('taxon_name')).toBe('red fox');
			expect(requestUrl.searchParams.has('q')).toBe(false);
		});

		it('preserves valid pagination metadata and normalises feed observations', async () => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(
				new Response(
					JSON.stringify({
						total_results: 3,
						page: 2,
						per_page: 1,
						results: [
							{
								id: 42,
								uuid: 'observation-42',
								observed_at: '2026-06-01T10:00:00Z',
								place_guess: 'Woodland',
								taxon: { name: 'Vulpes vulpes', preferred_common_name: 'Red fox' },
								user: { name: 'Wildlife observer', login: 'observer' },
								photos: [{ id: 420, url: 'https://photos.example/420/medium.jpg' }]
							}
						]
					}),
					{ headers: { 'Content-Type': 'application/json' } }
				)
			);

			await expect(
				fetchINaturalistPhotos({ page: 2, perPage: 1, qualityGrade: 'research' })
			).resolves.toMatchObject({
				pagination: { page: 2, perPage: 1, totalResults: 3, hasMore: true },
				items: [
					{
						id: 42,
						uuid: 'observation-42',
						title: 'Red fox',
						speciesName: 'Vulpes vulpes',
						locationName: 'Woodland',
						observerName: 'Wildlife observer',
						source: {
							photoId: 420,
							mediumUrl: 'https://photos.example/420/medium.jpg'
						}
					}
				]
			});
		});

		it.each(['total_results', 'page', 'per_page'])(
			'rejects a response missing required %s metadata',
			async (metadataField) => {
				const payload: Record<string, unknown> = {
					total_results: 1,
					page: 1,
					per_page: 30,
					results: [
						{
							id: 1,
							photos: [{ id: 2, url: 'https://photos.example/image.jpg' }]
						}
					]
				};
				delete payload[metadataField];
				vi.spyOn(globalThis, 'fetch').mockResolvedValue(
					new Response(JSON.stringify(payload), {
						headers: { 'Content-Type': 'application/json' }
					})
				);

				await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
					apiError: { code: 'UPSTREAM_INVALID_RESPONSE' }
				});
			}
		);

		it.each([
			{ id: 1 },
			{ id: 1, photos: 'not-an-array' },
			{ id: 1, photos: [{ id: 2 }] },
			{ id: 1, photos: [{ id: 2, url: 'https://photos.example/image.jpg' }], taxon: 'fox' },
			{ id: 1, photos: [{ id: 2, url: 'https://photos.example/image.jpg' }], user: [] }
		])('rejects malformed observation structures', async (observation) => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(
				new Response(
					JSON.stringify({
						total_results: 1,
						page: 1,
						per_page: 30,
						results: [observation]
					}),
					{ headers: { 'Content-Type': 'application/json' } }
				)
			);

			await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
				apiError: { code: 'UPSTREAM_INVALID_RESPONSE' }
			});
		});

		it('maps upstream rate limiting to a retryable typed error', async () => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 429 }));

			await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
				apiError: {
					code: 'UPSTREAM_RATE_LIMITED',
					retryable: true
				},
				status: 429
			});
		});

		it('maps upstream server failures to a retryable unavailable error', async () => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 503 }));

			await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
				apiError: {
					code: 'UPSTREAM_UNAVAILABLE',
					retryable: true
				},
				status: 503
			});
		});

		it('maps malformed upstream JSON to a typed invalid-response error', async () => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(
				new Response('{invalid', { headers: { 'Content-Type': 'application/json' } })
			);

			const request = fetchINaturalistPhotos(query);
			await expect(request).rejects.toBeInstanceOf(INaturalistRequestError);
			await expect(request).rejects.toMatchObject({
				apiError: {
					code: 'UPSTREAM_INVALID_RESPONSE',
					retryable: true
				}
			});
		});

		it('maps network failures to a retryable network error', async () => {
			vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'));

			await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
				apiError: {
					code: 'NETWORK_ERROR',
					retryable: true
				}
			});
		});

		it('maps an aborted upstream request to a retryable timeout error', async () => {
			const abortController = new AbortController();
			abortController.abort();
			vi.spyOn(globalThis, 'fetch').mockRejectedValue(
				new DOMException('The operation was aborted.', 'AbortError')
			);

			await expect(fetchINaturalistPhotos(query, abortController.signal)).rejects.toMatchObject({
				apiError: {
					code: 'UPSTREAM_TIMEOUT',
					retryable: true
				},
				status: 504
			});
		});

		it('maps malformed upstream payload shapes to invalid-response errors', async () => {
			vi.spyOn(globalThis, 'fetch').mockResolvedValue(
				new Response(JSON.stringify({ results: [{ unexpected: true }] }), {
					headers: { 'Content-Type': 'application/json' }
				})
			);

			await expect(fetchINaturalistPhotos(query)).rejects.toMatchObject({
				apiError: {
					code: 'UPSTREAM_INVALID_RESPONSE',
					retryable: true
				}
			});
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
