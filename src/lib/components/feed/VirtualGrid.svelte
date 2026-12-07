<script lang="ts">
	import VirtualGridWindow from './VirtualGridWindow.svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import type { FeedViewMode } from '#lib/types/feed';
	import { calculateGridLayout, type VirtualGridLayout } from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		viewMode: FeedViewMode;
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, viewMode, loadingCount = 0, onOpen }: Props = $props();
	let container: HTMLDivElement;
	let layout = $state.raw<VirtualGridLayout & { gap: number; scrollMargin: number }>({
		columns: 3,
		rows: [],
		gap: 0,
		scrollMargin: 0
	});

	$effect(() => {
		const currentItems = items;
		const currentViewMode = viewMode;
		if (!container) return;

		function measureRows() {
			const width = container.clientWidth;
			const grid = container.querySelector('.grid');
			if (width === 0 || !grid) return;

			const gap = Number.parseFloat(getComputedStyle(grid).rowGap) || 0;
			const scrollMargin = container.getBoundingClientRect().top + window.scrollY;
			layout = {
				...calculateGridLayout(currentItems, width, gap, currentViewMode),
				gap,
				scrollMargin
			};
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

<div class="virtual-grid" class:compact-view={viewMode === 'compact'} bind:this={container}>
	<VirtualGridWindow {items} {viewMode} {layout} {loadingCount} {onOpen} />
</div>

<style>
	.virtual-grid {
		--grid-gap: clamp(0.75rem, 2vw, 1.25rem);
		width: 100%;
		container-type: inline-size;
	}
	.virtual-grid.compact-view {
		--grid-gap: 0;
	}
</style>
