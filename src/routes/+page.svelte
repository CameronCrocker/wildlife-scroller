<script lang="ts">
	import type { PageProps } from './$types';
	import { browser } from '$app/env';
	import { untrack } from 'svelte';
	import FeedFilters from '#lib/components/feed/FeedFilters.svelte';
	import FeedErrorBanner from '#lib/components/feed/FeedErrorBanner.svelte';
	import FeedStaleNotice from '#lib/components/feed/FeedStaleNotice.svelte';
	import PhotoErrorBanner from '#lib/components/feed/PhotoErrorBanner.svelte';
	import FeedSentinel from '#lib/components/feed/FeedSentinel.svelte';
	import VirtualGrid from '#lib/components/feed/VirtualGrid.svelte';
	import { FeedPageController } from '#lib/state/feed-page.svelte';
	import PhotoLightbox from '#lib/components/lightbox/PhotoLightbox.svelte';

	let { data }: PageProps = $props();
	const initialData = untrack(() => data);
	const controller = new FeedPageController({
		initial: initialData.initial,
		filters: initialData.filters,
		initialViewMode: initialData.viewMode,
		initialPhoto: initialData.initialPhoto,
		initialSelectedPhotoId: initialData.selectedPhotoId,
		initialError: initialData.initialError
	});
	const feed = controller.feed;
	const query = $derived(controller.filters.q ?? '');
	const qualityGrade = $derived(controller.filters.qualityGrade ?? 'research');
	const viewMode = $derived(controller.viewMode);

	$effect(() => {
		if (!browser) return;
		return untrack(() => controller.attachUrlSync());
	});

	const activePhotoIndex = $derived(controller.activePhotoIndex);
	const activePhoto = $derived(controller.activePhoto);
	const previousPhoto = $derived(activePhotoIndex > 0 ? feed.items[activePhotoIndex - 1] : null);
	const nextPhoto = $derived(
		activePhotoIndex >= 0 && activePhotoIndex < feed.items.length - 1
			? feed.items[activePhotoIndex + 1]
			: null
	);
</script>

<main class="mx-auto min-h-screen max-w-[94rem] p-[clamp(1.25rem,4vw,3.5rem)]">
	<header class="mb-8 max-w-[44rem]">
		<p class="mb-2.5 text-xs font-extrabold tracking-[0.14em] text-sage uppercase">Field journal</p>
		<h1 class="m-0 font-display text-[clamp(2.8rem,8vw,6.5rem)] leading-[0.9] tracking-[-0.06em]">
			Wildlife Scroller
		</h1>
		<p class="mt-5 max-w-[34rem] text-[clamp(1rem,2vw,1.2rem)] leading-relaxed text-muted">
			Small moments from the wild, collected in an endless visual journal.
		</p>
	</header>

	<FeedFilters
		{query}
		{qualityGrade}
		{viewMode}
		onApply={controller.applyFilters}
		onViewModeChange={controller.setViewMode}
	/>

	{#if feed.status === 'error' && feed.error}
		<FeedErrorBanner
			message={feed.error.message}
			retryable={feed.error.retryable}
			onRetry={() => feed.retry()}
		/>
	{/if}
	{#if feed.isStale}
		<FeedStaleNotice refreshing={feed.status !== 'error'} />
	{/if}

	{#if initialData.initialPhotoError}
		<PhotoErrorBanner message={initialData.initialPhotoError} />
	{/if}

	<VirtualGrid
		items={feed.items}
		{viewMode}
		loadingCount={feed.status === 'loading' && feed.items.length === 0 ? 30 : 0}
		onOpen={(photo) => controller.openPhoto(photo.id)}
	/>

	<FeedSentinel
		disabled={!feed.hasMore || feed.status === 'loading' || feed.status === 'error'}
		onVisible={() => void feed.loadMore()}
	/>

	{#if feed.hasMore}
		<button
			class="mx-auto my-8 block min-h-11 cursor-pointer rounded-full border-0 bg-forest px-5 py-3 font-extrabold text-white transition-colors hover:bg-forest/90 focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-3 disabled:cursor-wait disabled:opacity-65"
			type="button"
			disabled={feed.status === 'loading' || (feed.status === 'error' && !feed.error?.retryable)}
			onclick={() => feed.loadMore()}
		>
			{feed.status === 'loading' ? 'Loading…' : 'Load more'}
		</button>
	{/if}

	{#if activePhoto}
		<PhotoLightbox
			photo={activePhoto}
			{previousPhoto}
			{nextPhoto}
			hasPrevious={activePhotoIndex > 0}
			hasNext={activePhotoIndex >= 0 && activePhotoIndex < feed.items.length - 1}
			onClose={controller.closePhoto}
			onPrevious={controller.previousPhoto}
			onNext={controller.nextPhoto}
		/>
	{/if}
</main>
