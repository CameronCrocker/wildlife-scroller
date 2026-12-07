import type { PhotoItem } from '#lib/types/photos';
import type { FeedViewMode } from '#lib/types/feed';
import {
	PHOTO_CARD_ASPECT_HEIGHT,
	PHOTO_CARD_ASPECT_WIDTH,
	PHOTO_CARD_CAPTION_HEIGHT
} from './photoAspectRatio';

export interface VirtualGridRow {
	items: PhotoItem[];
	height: number;
	rowCount: number;
}

export interface VirtualGridLayout {
	columns: number;
	rows: VirtualGridRow[];
}

export function calculateGridLayout(
	items: PhotoItem[],
	width: number,
	gap: number,
	viewMode: FeedViewMode = 'normal'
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
	const imageHeight = (columnWidth * PHOTO_CARD_ASPECT_HEIGHT) / PHOTO_CARD_ASPECT_WIDTH;
	const tileHeight = imageHeight + (viewMode === 'normal' ? PHOTO_CARD_CAPTION_HEIGHT : 0);
	const groupCapacity = columns * (viewMode === 'compact' ? 2 : 1);
	const rows: VirtualGridRow[] = [];

	for (let index = 0; index < items.length; index += groupCapacity) {
		const rowItems = items.slice(index, index + groupCapacity);
		const rowCount = Math.ceil(rowItems.length / columns);
		rows.push({
			items: rowItems,
			height: tileHeight * rowCount + gap * (rowCount - 1),
			rowCount
		});
	}

	return { columns, rows };
}
