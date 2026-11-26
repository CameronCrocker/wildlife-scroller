<script lang="ts">
	import PhotoCard from './PhotoCard.svelte';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		items: PhotoItem[];
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, loadingCount = 0, onOpen }: Props = $props();
	let container: HTMLDivElement;
	let columns = $state(3);
	let startIndex = $state(0);
	let endIndex = $state(30);

	const visibleItems = $derived(items.slice(startIndex, endIndex));
	const skeletonItems = $derived(Array.from({ length: loadingCount }, (_, index) => index));

	$effect(() => {
		if (!container) return;

		function updateWindow() {
			const width = container.clientWidth;
			columns = width >= 1050 ? 3 : width >= 700 ? 2 : 1;
			const viewportTop = Math.max(0, window.scrollY - container.getBoundingClientRect().top);
			const estimatedRowHeight = 420;
			const firstRow = Math.floor(viewportTop / estimatedRowHeight);
			startIndex = Math.max(0, (firstRow - 4) * columns);
			const visibleRows = Math.ceil(window.innerHeight / estimatedRowHeight);
			endIndex = Math.min(items.length, (firstRow + visibleRows + 4) * columns);
		}

		const resizeObserver = new ResizeObserver(updateWindow);
		resizeObserver.observe(container);
		window.addEventListener('scroll', updateWindow, { passive: true });
		window.addEventListener('resize', updateWindow);
		updateWindow();

		return () => {
			resizeObserver.disconnect();
			window.removeEventListener('scroll', updateWindow);
			window.removeEventListener('resize', updateWindow);
		};
	});
</script>

<div class="virtual-grid" bind:this={container}>
	{#if loadingCount > 0}
		<div
			class="grid skeleton-grid"
			style:--columns={columns}
			aria-label="Loading wildlife observations"
			aria-busy="true"
		>
			{#each skeletonItems as skeleton (skeleton)}
				<SkeletonCard width={4} height={3} />
			{/each}
		</div>
	{:else}
		<div class="grid" style:--columns={columns} aria-label="Wildlife photo feed">
			{#each visibleItems as photo, index (`${photo.id}-${photo.uuid}-${photo.photoId}`)}
				<PhotoCard {photo} eager={startIndex + index < 3} {onOpen} />
			{/each}
		</div>
	{/if}
</div>

<style>
	.virtual-grid {
		width: 100%;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: clamp(0.75rem, 2vw, 1.25rem);
		align-items: start;
	}
	.grid :global(.aspect-ratio-box),
	.grid :global(.skeleton-card),
	.grid :global(.photo-card) {
		aspect-ratio: 4 / 3;
	}
	@media (max-width: 1049px) {
		.virtual-grid {
			--columns: 2;
		}
	}
	@media (max-width: 699px) {
		.virtual-grid {
			--columns: 1;
		}
	}
</style>
