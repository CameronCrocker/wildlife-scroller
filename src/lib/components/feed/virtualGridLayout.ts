import type { PhotoItem } from '#lib/types/photos';
import type { FeedViewMode } from '#lib/types/feed';
import { PHOTO_CARD_ASPECT_HEIGHT, PHOTO_CARD_ASPECT_WIDTH } from './photoAspectRatio';

export interface VirtualGridRow {
	items: PhotoItem[];
	height: number;
	rowCount: number;
	placements?: GridItemPlacement[];
}

export interface GridItemPlacement {
	column: number;
	row: number;
	columnSpan: number;
	rowSpan: number;
}

export interface VirtualGridLayout {
	columns: number;
	rows: VirtualGridRow[];
}

export function calculateGridLayout(
	items: PhotoItem[],
	width: number,
	gap: number,
	viewMode: FeedViewMode = 'normal',
	expandedPhotoId: number | null = null,
	canExpand = false
): VirtualGridLayout {
	const columns =
		viewMode === 'compact'
			? width >= 1050
				? 7
				: width >= 700
					? 5
					: 2
			: width >= 1050
				? 3
				: width >= 700
					? 2
					: 1;
	const columnWidth = (width - gap * (columns - 1)) / columns;
	const rowHeight = (columnWidth * PHOTO_CARD_ASPECT_HEIGHT) / PHOTO_CARD_ASPECT_WIDTH;
	const rows: VirtualGridRow[] = [];
	const groupCapacity = viewMode === 'compact' ? columns * 2 : columns;

	if (viewMode !== 'compact') {
		appendRows(rows, items, columns, columns, rowHeight, gap);
		return { columns, rows };
	}

	const expandedIndex =
		canExpand && width >= 700 && expandedPhotoId !== null
			? items.findIndex((photo) => photo.id === expandedPhotoId)
			: -1;
	const compactGroupCapacity = canExpand && width >= 700 ? groupCapacity - 3 : groupCapacity;
	appendRows(rows, items, compactGroupCapacity, columns, rowHeight, gap, canExpand && width >= 700);

	const baseLayout = { columns, rows };
	return expandedIndex < 0 || expandedPhotoId === null
		? baseLayout
		: applyExpandedPhoto(baseLayout, expandedPhotoId);
}

export function applyExpandedPhoto(
	layout: VirtualGridLayout,
	expandedPhotoId: number | null
): VirtualGridLayout {
	if (expandedPhotoId === null) return layout;

	const rowIndex = layout.rows.findIndex((row) =>
		row.items.some((photo) => photo.id === expandedPhotoId)
	);
	if (rowIndex < 0) return layout;

	const row = layout.rows[rowIndex];
	const photoIndex = row.items.findIndex((photo) => photo.id === expandedPhotoId);
	const absoluteIndex =
		layout.rows
			.slice(0, rowIndex)
			.reduce((total, currentRow) => total + currentRow.items.length, 0) + photoIndex;
	const rows = layout.rows.slice();
	rows[rowIndex] = {
		...row,
		placements: placeExpandedGroup(
			row.items,
			expandedPhotoId,
			layout.columns,
			Math.min((absoluteIndex % layout.columns) + 1, layout.columns - 1)
		)
	};

	return { ...layout, rows };
}

function appendRows(
	rows: VirtualGridRow[],
	items: PhotoItem[],
	groupCapacity: number,
	columns: number,
	rowHeight: number,
	gap: number,
	reserveSecondRow = false
): void {
	for (let index = 0; index < items.length; index += groupCapacity) {
		const rowItems = items.slice(index, index + groupCapacity);
		const rowCount = reserveSecondRow || rowItems.length > columns ? 2 : 1;
		rows.push({
			items: rowItems,
			height: rowHeight * rowCount + gap * (rowCount - 1),
			rowCount
		});
	}
}

function placeExpandedGroup(
	items: PhotoItem[],
	expandedPhotoId: number,
	columns: number,
	preferredColumn: number
): GridItemPlacement[] {
	const expandedIndex = items.findIndex((photo) => photo.id === expandedPhotoId);
	const placements = new Array<GridItemPlacement>(items.length);
	const firstCell = preferredColumn - 1;
	const occupiedCells = new Set([
		firstCell,
		firstCell + 1,
		firstCell + columns,
		firstCell + columns + 1
	]);
	placements[expandedIndex] = {
		column: preferredColumn,
		row: 1,
		columnSpan: 2,
		rowSpan: 2
	};

	let nextCell = 0;
	for (let index = 0; index < items.length; index += 1) {
		if (index === expandedIndex) continue;

		while (occupiedCells.has(nextCell)) nextCell += 1;
		const row = Math.floor(nextCell / columns) + 1;
		const column = (nextCell % columns) + 1;
		placements[index] = { column, row, columnSpan: 1, rowSpan: 1 };
		occupiedCells.add(nextCell);
		nextCell += 1;
	}

	return placements;
}
