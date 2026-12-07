import { describe, expect, it } from 'vitest';
import type { PhotoItem } from '#lib/types/photos';
import { calculateGridLayout } from './virtualGridLayout';
import { PHOTO_CARD_CAPTION_HEIGHT } from './photoAspectRatio';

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
	it('adds a fixed caption height to uniform four-by-three normal rows', () => {
		const layout = calculateGridLayout(
			[createPhoto(1, 2, 1), createPhoto(2, 1, 2), createPhoto(3, 4, 3)],
			1200,
			20
		);

		expect(layout.columns).toBe(3);
		expect(layout.rows[0].height).toBeCloseTo((386.6666666667 * 3) / 4 + PHOTO_CARD_CAPTION_HEIGHT);
	});

	it('uses the four-by-three image fallback plus caption when dimensions are invalid', () => {
		const layout = calculateGridLayout([createPhoto(1, 0, 100)], 600, 0);

		expect(layout.rows[0].height).toBe(450 + PHOTO_CARD_CAPTION_HEIGHT);
	});

	it('fills compact two-row groups to capacity without reserving hover space', () => {
		const items = Array.from({ length: 23 }, (_, index) => createPhoto(index, 4, 3));
		const layout = calculateGridLayout(items, 1400, 0, 'compact');

		expect(layout.columns).toBe(7);
		expect(layout.rows.map((row) => row.items.length)).toEqual([14, 9]);
		expect(layout.rows.map((row) => row.rowCount)).toEqual([2, 2]);
		expect(layout.rows[0].height).toBe(300);
		expect(layout.rows.flatMap((row) => row.items).map((photo) => photo.id)).toEqual(
			items.map((photo) => photo.id)
		);
	});

	it('uses responsive compact columns at tablet and mobile widths', () => {
		const items = Array.from({ length: 13 }, (_, index) => createPhoto(index, 4, 3));
		const tablet = calculateGridLayout(items, 800, 0, 'compact');
		const mobile = calculateGridLayout(items, 600, 0, 'compact');

		expect(tablet.columns).toBe(5);
		expect(tablet.rows[0].items).toHaveLength(10);
		expect(mobile.columns).toBe(2);
		expect(mobile.rows[0].items).toHaveLength(4);
	});
});
