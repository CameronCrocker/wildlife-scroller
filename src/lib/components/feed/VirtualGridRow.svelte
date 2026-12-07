<script lang="ts">
	import PhotoCard from './PhotoCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		items: PhotoItem[];
		columns: number;
		rowCount: number;
		height: number;
		transform: string;
		compact: boolean;
		eager: boolean;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, columns, rowCount, height, transform, compact, eager, onOpen }: Props = $props();

	function openPhoto(photo: PhotoItem) {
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
		<div class="virtual-grid__tile" role="presentation">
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
</style>
