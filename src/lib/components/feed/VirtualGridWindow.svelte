<script lang="ts">
	import { fromStore } from 'svelte/store';
	import { untrack } from 'svelte';
	import { createWindowVirtualizer } from '@tanstack/svelte-virtual';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { FeedViewMode } from '#lib/types/feed';
	import type { PhotoItem } from '#lib/types/photos';
	import { PHOTO_CARD_CAPTION_HEIGHT } from './photoAspectRatio';
	import VirtualGridRow from './VirtualGridRow.svelte';
	import type { VirtualGridLayout } from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		viewMode: FeedViewMode;
		layout: VirtualGridLayout & { gap: number; scrollMargin: number };
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, viewMode, layout, loadingCount = 0, onOpen }: Props = $props();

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
			{#if viewMode === 'normal'}
				<div class="polaroid-skeleton" aria-hidden="true">
					<SkeletonCard width={4} height={3} />
					<div class="polaroid-skeleton__caption" style:height={`${PHOTO_CARD_CAPTION_HEIGHT}px`}>
						<span class="polaroid-skeleton__title"></span>
						<span class="polaroid-skeleton__meta"></span>
						<span class="polaroid-skeleton__location"></span>
					</div>
				</div>
			{:else}
				<SkeletonCard width={4} height={3} />
			{/if}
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
					columns={layout.columns}
					rowCount={row.rowCount}
					height={virtualRow.size}
					transform={`translateY(${virtualRow.start - layout.scrollMargin}px)`}
					compact={viewMode === 'compact'}
					eager={virtualRow.index === 0}
					{onOpen}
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
	.polaroid-skeleton {
		min-width: 0;
		overflow: hidden;
		border-radius: 1.25rem;
		background: var(--color-paper-surface);
		box-shadow: 0 8px 24px rgb(10 21 13 / 0.09);
	}
	.polaroid-skeleton :global(.skeleton-card) {
		border-radius: 0;
	}
	.polaroid-skeleton :global(.skeleton-line) {
		display: none;
	}
	.polaroid-skeleton__caption {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.45rem;
		padding: 0.6rem 0.875rem;
	}
	.polaroid-skeleton__caption span {
		display: block;
		height: 0.55rem;
		border-radius: 999px;
		background: rgb(23 32 25 / 0.12);
	}
	.polaroid-skeleton__caption .polaroid-skeleton__title {
		width: 54%;
		height: 0.9rem;
	}
	.polaroid-skeleton__meta {
		width: 38%;
	}
	.polaroid-skeleton__location {
		width: 28%;
	}
</style>
