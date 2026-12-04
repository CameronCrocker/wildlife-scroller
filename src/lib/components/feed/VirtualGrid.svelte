<script lang="ts">
	import VirtualGridWindow from './VirtualGridWindow.svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import type { FeedViewMode } from '#lib/types/feed';
	import {
		applyExpandedPhoto,
		calculateGridLayout,
		type VirtualGridLayout
	} from './virtualGridLayout';

	interface Props {
		items: PhotoItem[];
		viewMode: FeedViewMode;
		loadingCount?: number;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { items, viewMode, loadingCount = 0, onOpen }: Props = $props();
	let container: HTMLDivElement;
	let expandedPhotoId = $state<number | null>(null);
	let supportsHoverExpansion = $state(false);
	let baseLayout = $state.raw<VirtualGridLayout & { gap: number; scrollMargin: number }>({
		columns: 3,
		rows: [],
		gap: 0,
		scrollMargin: 0
	});
	const layout = $derived.by(() => {
		const activePhotoId = supportsHoverExpansion && viewMode === 'compact' ? expandedPhotoId : null;
		return {
			...applyExpandedPhoto(baseLayout, activePhotoId),
			gap: baseLayout.gap,
			scrollMargin: baseLayout.scrollMargin
		};
	});

	function handleExpandedPhotoChange(photoId: number | null, sourcePhotoId?: number) {
		if (photoId === null) {
			if (sourcePhotoId === undefined || expandedPhotoId === sourcePhotoId) {
				expandedPhotoId = null;
			}
			return;
		}

		if (supportsHoverExpansion && viewMode === 'compact') {
			expandedPhotoId = photoId;
		}
	}

	$effect(() => {
		const currentItems = items;
		const currentViewMode = viewMode;
		if (!container) return;

		function measureRows() {
			const width = container.clientWidth;
			const grid = container.querySelector('.grid');
			if (width === 0 || !grid) return;

			const gap = Number.parseFloat(getComputedStyle(grid).rowGap) || 0;
			const expansionMedia = window.matchMedia?.('(hover: hover) and (pointer: fine)');
			const supportsExpansion =
				currentViewMode === 'compact' && width >= 700 && (expansionMedia?.matches ?? false);
			supportsHoverExpansion = supportsExpansion;
			if (!supportsExpansion && expandedPhotoId !== null) {
				expandedPhotoId = null;
			}
			const scrollMargin = container.getBoundingClientRect().top + window.scrollY;
			baseLayout = {
				...calculateGridLayout(currentItems, width, gap, currentViewMode, null, supportsExpansion),
				gap,
				scrollMargin
			};
		}

		function updateScrollMargin() {
			const scrollMargin = container.getBoundingClientRect().top + window.scrollY;
			if (Math.abs(scrollMargin - baseLayout.scrollMargin) > 0.5) {
				baseLayout = { ...baseLayout, scrollMargin };
			}
		}

		const resizeObserver = new ResizeObserver(measureRows);
		const expansionMedia = window.matchMedia?.('(hover: hover) and (pointer: fine)');
		expansionMedia?.addEventListener('change', measureRows);
		resizeObserver.observe(container);
		window.addEventListener('resize', measureRows);
		window.addEventListener('scroll', updateScrollMargin, { passive: true });
		measureRows();

		return () => {
			resizeObserver.disconnect();
			expansionMedia?.removeEventListener('change', measureRows);
			window.removeEventListener('resize', measureRows);
			window.removeEventListener('scroll', updateScrollMargin);
		};
	});
</script>

<div class="virtual-grid" class:compact-view={viewMode === 'compact'} bind:this={container}>
	<VirtualGridWindow
		{items}
		{viewMode}
		{layout}
		{loadingCount}
		{onOpen}
		onExpandedPhotoChange={handleExpandedPhotoChange}
	/>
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
