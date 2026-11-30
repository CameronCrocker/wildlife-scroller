import type { PhotoItem } from '#lib/types/photos';
import { PHOTO_CARD_ASPECT_HEIGHT, PHOTO_CARD_ASPECT_WIDTH } from './photoAspectRatio';

export interface VirtualGridRow {
	items: PhotoItem[];
	height: number;
}

export interface VirtualGridLayout {
	columns: number;
	rows: VirtualGridRow[];
}

export function calculateGridLayout(
	items: PhotoItem[],
	width: number,
	gap: number
): VirtualGridLayout {
	const columns = width >= 1050 ? 3 : width >= 700 ? 2 : 1;
	const columnWidth = (width - gap * (columns - 1)) / columns;
	const rows: VirtualGridRow[] = [];

	for (let index = 0; index < items.length; index += columns) {
		const rowItems = items.slice(index, index + columns);
		rows.push({
			items: rowItems,
			height: (columnWidth * PHOTO_CARD_ASPECT_HEIGHT) / PHOTO_CARD_ASPECT_WIDTH
		});
	}

	return { columns, rows };
}
