<script lang="ts">
	import { fromStore } from 'svelte/store';
	import { untrack } from 'svelte';
	import { createWindowVirtualizer } from '@tanstack/svelte-virtual';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { FeedViewMode } from '#lib/types/feed';
	import type { PhotoItem } from '#lib/types/photos';
	import VirtualGridRow from './VirtualGridRow.svelte';
	import type { VirtualGridLayout } from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		viewMode: FeedViewMode;
		layout: VirtualGridLayout & { gap: number; scrollMargin: number };
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
		onExpandedPhotoChange?: (photoId: number | null, sourcePhotoId?: number) => void;
	}

	let {
		items,
		viewMode,
		layout,
		loadingCount = 0,
		onOpen,
		onExpandedPhotoChange
	}: Props = $props();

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
	const geometryKey = $derived(
		[
			layout.columns,
			layout.rows.length,
			layout.gap,
			layout.scrollMargin,
			...layout.rows.map((row) => `${row.items[0]?.id ?? ''}:${row.height}:${row.rowCount}`)
		].join('|')
	);

	$effect(() => {
		const currentGeometryKey = geometryKey;
		untrack(() => {
			void currentGeometryKey;
			const currentLayout = layout;
			const instance = virtualizer.current;
			instance.setOptions({
				count: currentLayout.rows.length,
				gap: currentLayout.gap,
				scrollMargin: currentLayout.scrollMargin
			});
			instance.measure();
		});
	});
</script>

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
				<VirtualGridRow
					items={row.items}
					placements={row.placements}
					columns={layout.columns}
					rowCount={row.rowCount}
					height={virtualRow.size}
					transform={`translateY(${virtualRow.start - layout.scrollMargin}px)`}
					compact={viewMode === 'compact'}
					eager={virtualRow.index === 0}
					{onOpen}
					{onExpandedPhotoChange}
				/>
			{/if}
		{/each}
	</div>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: var(--grid-gap);
		align-items: start;
	}
	.virtual-grid__content {
		position: relative;
	}
</style>
