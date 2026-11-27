<script lang="ts">
	import { fromStore } from 'svelte/store';
	import { untrack } from 'svelte';
	import { createWindowVirtualizer } from '@tanstack/svelte-virtual';
	import PhotoCard from './PhotoCard.svelte';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import { calculateGridLayout, type VirtualGridLayout } from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, loadingCount = 0, onOpen }: Props = $props();
	let container: HTMLDivElement;
	let layout = $state.raw<VirtualGridLayout & { gap: number; scrollMargin: number }>({
		columns: 3,
		rows: [],
		gap: 0,
		scrollMargin: 0
	});

	const virtualizerStore = createWindowVirtualizer<HTMLDivElement>({
		count: 0,
		estimateSize: (index) => layout.rows[index]?.height ?? 420,
		getItemKey: (index) => layout.rows[index]?.items[0]?.id ?? index,
		overscan: 3
	});
	const virtualizer = fromStore(virtualizerStore);
	const virtualRows = $derived(virtualizer.current.getVirtualItems());
	const totalHeight = $derived(virtualizer.current.getTotalSize());
	const skeletonItems = $derived(Array.from({ length: loadingCount }, (_, index) => index));

	$effect(() => {
		const currentLayout = layout;
		untrack(() => {
			const instance = virtualizer.current;
			instance.setOptions({
				count: currentLayout.rows.length,
				gap: currentLayout.gap,
				scrollMargin: currentLayout.scrollMargin
			});
			instance.measure();
		});
	});

	$effect(() => {
		const currentItems = items;
		if (!container) return;

		function measureRows() {
			const width = container.clientWidth;
			const grid = container.querySelector('.grid');
			if (width === 0 || !grid) return;

			const gap = Number.parseFloat(getComputedStyle(grid).rowGap) || 0;
			const scrollMargin = container.getBoundingClientRect().top + window.scrollY;
			layout = { ...calculateGridLayout(currentItems, width, gap), gap, scrollMargin };
		}

		function updateScrollMargin() {
			const scrollMargin = container.getBoundingClientRect().top + window.scrollY;
			if (Math.abs(scrollMargin - layout.scrollMargin) > 0.5) {
				layout = { ...layout, scrollMargin };
			}
		}

		const resizeObserver = new ResizeObserver(measureRows);
		resizeObserver.observe(container);
		window.addEventListener('resize', measureRows);
		window.addEventListener('scroll', updateScrollMargin, { passive: true });
		measureRows();

		return () => {
			resizeObserver.disconnect();
			window.removeEventListener('resize', measureRows);
			window.removeEventListener('scroll', updateScrollMargin);
		};
	});
</script>

<div class="virtual-grid" bind:this={container}>
	{#if loadingCount > 0}
		<div
			class="grid skeleton-grid"
			style:--columns={layout.columns}
			aria-label="Loading wildlife observations"
			aria-busy="true"
		>
			{#each skeletonItems as skeleton (skeleton)}
				<SkeletonCard width={4} height={3} />
			{/each}
		</div>
	{:else}
		<div
			class="grid virtual-grid__content"
			style:--columns={layout.columns}
			style:height={`${totalHeight}px`}
			aria-label="Wildlife photo feed"
		>
			{#each virtualRows as virtualRow (virtualRow.key)}
				{@const row = layout.rows[virtualRow.index]}
				{#if row}
					<div
						class="virtual-grid__row"
						style:--columns={layout.columns}
						style:height={`${virtualRow.size}px`}
						style:transform={`translateY(${virtualRow.start - layout.scrollMargin}px)`}
					>
						{#each row.items as photo, index (`${photo.id}-${photo.uuid}-${photo.photoId}`)}
							<PhotoCard {photo} eager={virtualRow.index === 0 && index < 3} {onOpen} />
						{/each}
					</div>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	.virtual-grid {
		--grid-gap: clamp(0.75rem, 2vw, 1.25rem);
		width: 100%;
		container-type: inline-size;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: var(--grid-gap);
		align-items: start;
	}
	.grid :global(.aspect-ratio-box),
	.grid :global(.skeleton-card) {
		aspect-ratio: 4 / 3;
	}
	.virtual-grid__content {
		position: relative;
	}
	.virtual-grid__row {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		width: 100%;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		column-gap: var(--grid-gap);
		align-items: start;
	}
	@container (max-width: 699px) {
		.grid,
		.virtual-grid__row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (min-width: 700px) and (max-width: 1049px) {
		.grid,
		.virtual-grid__row {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
