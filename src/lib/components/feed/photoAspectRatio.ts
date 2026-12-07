import type { PhotoDimensions } from '#lib/types/photos';

export const PHOTO_CARD_ASPECT_WIDTH = 4;
export const PHOTO_CARD_ASPECT_HEIGHT = 3;
export const PHOTO_CARD_CAPTION_HEIGHT = 104;

export function getValidPhotoDimensions(dimensions: PhotoDimensions | null): PhotoDimensions {
	if (
		!dimensions ||
		!Number.isFinite(dimensions.width) ||
		!Number.isFinite(dimensions.height) ||
		dimensions.width <= 0 ||
		dimensions.height <= 0
	) {
		return { width: PHOTO_CARD_ASPECT_WIDTH, height: PHOTO_CARD_ASPECT_HEIGHT };
	}

	return dimensions;
}
