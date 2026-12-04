import { describe, expect, it } from 'vitest';
import type { PhotoItem } from '#lib/types/photos';
import { applyExpandedPhoto, calculateGridLayout } from './virtualGridLayout';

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

	it('uses dense compact panels with more columns', () => {
		const items = Array.from({ length: 23 }, (_, index) => createPhoto(index, 4, 3));
		const layout = calculateGridLayout(items, 1400, 0, 'compact');

		expect(layout.columns).toBe(7);
		expect(layout.rows.map((row) => row.items.length)).toEqual([14, 9]);
		expect(layout.rows.map((row) => row.rowCount)).toEqual([2, 2]);
		expect(layout.rows[0].height).toBe(300);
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

	it('places expanded tiles in non-overlapping two-by-two areas throughout the feed', () => {
		const items = Array.from({ length: 23 }, (_, index) => createPhoto(index, 4, 3));
		for (const expandedPhotoId of [0, 5, 10, 11, 12, 13, 14, 22]) {
			const layout = calculateGridLayout(items, 1400, 0, 'compact', expandedPhotoId, true);
			const expandedRow = layout.rows.find((row) => row.placements);

			expect(expandedRow).toBeDefined();
			expect(expandedRow?.items.map((photo) => photo.id)).toContain(expandedPhotoId);
			const expandedIndex =
				expandedRow?.items.findIndex((photo) => photo.id === expandedPhotoId) ?? -1;
			expect(expandedRow?.placements?.[expandedIndex]).toEqual({
				column: Math.min((expandedPhotoId % 7) + 1, 6),
				row: 1,
				columnSpan: 2,
				rowSpan: 2
			});

			const occupied = new Set<string>();
			expandedRow?.placements?.forEach(({ column, row, columnSpan, rowSpan }) => {
				for (let currentRow = row; currentRow < row + rowSpan; currentRow += 1) {
					for (
						let currentColumn = column;
						currentColumn < column + columnSpan;
						currentColumn += 1
					) {
						const cell = `${currentRow}:${currentColumn}`;
						expect(occupied.has(cell)).toBe(false);
						occupied.add(cell);
					}
				}
			});
			expect(occupied.size).toBe((expandedRow?.items.length ?? 0) + 3);
			expect(
				layout.rows
					.flatMap((gridRow) => gridRow.items)
					.map((photo) => photo.id)
					.sort()
			).toEqual(items.map((photo) => photo.id).sort());
		}
	});

	it('keeps compact row membership stable when the expanded tile changes', () => {
		const items = Array.from({ length: 23 }, (_, index) => createPhoto(index, 4, 3));
		const baseLayout = calculateGridLayout(items, 1400, 0, 'compact', null, true);
		const expandedLayout = applyExpandedPhoto(baseLayout, 13);

		expect(baseLayout.rows.map((row) => row.items.length)).toEqual([11, 11, 1]);
		expect(expandedLayout.rows[0]).toBe(baseLayout.rows[0]);
		expect(expandedLayout.rows[1]).not.toBe(baseLayout.rows[1]);
		expect(expandedLayout.rows[2]).toBe(baseLayout.rows[2]);
		expect(expandedLayout.rows.map((row) => row.height)).toEqual(
			baseLayout.rows.map((row) => row.height)
		);
	});
});
