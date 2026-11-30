import { describe, expect, it } from 'vitest';
import type { PhotoItem } from '#lib/types/photos';
import { calculateGridLayout } from './virtualGridLayout';

function createPhoto(id: number, width: number, height: number): PhotoItem {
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
		sourceUrl: `https://example.test/observations/${id}`,
		source: {
			photoId: id,
			licenceCode: null,
			originalUrl: `https://example.test/${id}/original.jpg`,
			squareUrl: `https://example.test/${id}/square.jpg`,
			smallUrl: `https://example.test/${id}/small.jpg`,
			mediumUrl: `https://example.test/${id}/medium.jpg`,
			largeUrl: `https://example.test/${id}/large.jpg`,
			attribution: '',
			dimensions: { width, height }
		}
	};
}

describe('calculateGridLayout', () => {
	it('uses uniform four-by-three row heights despite different source dimensions', () => {
		const layout = calculateGridLayout(
			[createPhoto(1, 2, 1), createPhoto(2, 1, 2), createPhoto(3, 4, 3)],
			1200,
			20
		);

		expect(layout.columns).toBe(3);
		expect(layout.rows[0].height).toBeCloseTo((386.6666666667 * 3) / 4);
	});

	it('uses the four-by-three fallback when source dimensions are invalid', () => {
		const layout = calculateGridLayout([createPhoto(1, 0, 100)], 600, 0);

		expect(layout.rows[0].height).toBe(450);
	});
});
