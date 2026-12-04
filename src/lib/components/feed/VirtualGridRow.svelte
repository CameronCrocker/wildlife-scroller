<script lang="ts">
	import PhotoCard from './PhotoCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import type { GridItemPlacement } from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		placements?: GridItemPlacement[];
		columns: number;
		rowCount: number;
		height: number;
		transform: string;
		compact: boolean;
		eager: boolean;
		onOpen?: (photo: PhotoItem) => void;
		onExpandedPhotoChange?: (photoId: number | null, sourcePhotoId?: number) => void;
	}

	let {
		items,
		placements,
		columns,
		rowCount,
		height,
		transform,
		compact,
		eager,
		onOpen,
		onExpandedPhotoChange
	}: Props = $props();

	function openPhoto(photo: PhotoItem) {
		onExpandedPhotoChange?.(null);
		onOpen?.(photo);
	}
</script>

<div
	class="virtual-grid__row"
	style:--columns={columns}
	style:--row-count={rowCount}
	style:height={`${height}px`}
	style:transform
>
	{#each items as photo, index (`${photo.id}-${photo.uuid}-${photo.photoId}`)}
		{@const placement = placements?.[index]}
		<div
			class="virtual-grid__tile"
			role="presentation"
			style:grid-column={placement
				? `${placement.column} / span ${placement.columnSpan}`
				: undefined}
			style:grid-row={placement ? `${placement.row} / span ${placement.rowSpan}` : undefined}
			onmouseenter={() => onExpandedPhotoChange?.(photo.id)}
			onmouseleave={() => onExpandedPhotoChange?.(null, photo.id)}
			onfocusin={() => onExpandedPhotoChange?.(photo.id)}
			onfocusout={() => onExpandedPhotoChange?.(null, photo.id)}
		>
			<PhotoCard {photo} {compact} eager={eager && index < 3} onOpen={openPhoto} />
		</div>
	{/each}
</div>

<style>
	.virtual-grid__row {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		width: 100%;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		column-gap: var(--grid-gap);
		grid-template-rows: repeat(var(--row-count), minmax(0, 1fr));
		row-gap: var(--grid-gap);
		align-items: stretch;
	}

	.virtual-grid__tile {
		min-width: 0;
		min-height: 0;
	}

	.virtual-grid__tile :global(.photo-card) {
		height: 100%;
	}

	:global(.virtual-grid__row:has(.virtual-grid__tile:hover, .virtual-grid__tile:focus-within)) {
		z-index: 1;
	}
</style>
