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
		initialPhoto: initialData.initialPhoto,
		initialSelectedPhotoId: initialData.selectedPhotoId,
		initialError: initialData.initialError
	});
	const feed = controller.feed;
	const query = $derived(controller.filters.q ?? '');
	const qualityGrade = $derived(controller.filters.qualityGrade ?? 'research');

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

<main>
	<header>
		<p class="eyebrow">Field journal</p>
		<h1>Wildlife Scroller</h1>
		<p class="intro">Small moments from the wild, collected in an endless visual journal.</p>
	</header>

	<FeedFilters {query} {qualityGrade} onApply={controller.applyFilters} />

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
		loadingCount={feed.status === 'loading' && feed.items.length === 0 ? 30 : 0}
		onOpen={(photo) => controller.openPhoto(photo.id)}
	/>

	<FeedSentinel
		disabled={!feed.hasMore || feed.status === 'loading' || feed.status === 'error'}
		onVisible={() => void feed.loadMore()}
	/>

	{#if feed.hasMore}
		<button
			class="load-more"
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

<style>
	:global(*) {
		box-sizing: border-box;
	}
	:global(body) {
		margin: 0;
		background: #f1efe7;
		color: #172019;
		font-family: Inter, ui-sans-serif, system-ui, sans-serif;
	}
	main {
		min-height: 100vh;
		max-width: 94rem;
		margin: 0 auto;
		padding: clamp(1.25rem, 4vw, 3.5rem);
	}
	header {
		max-width: 44rem;
		margin-bottom: 2rem;
	}
	.eyebrow {
		margin: 0 0 0.6rem;
		color: #6d755e;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	h1 {
		margin: 0;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(2.8rem, 8vw, 6.5rem);
		line-height: 0.9;
		letter-spacing: -0.06em;
	}
	.intro {
		max-width: 34rem;
		margin: 1.25rem 0 0;
		color: #596153;
		font-size: clamp(1rem, 2vw, 1.2rem);
		line-height: 1.6;
	}
	.load-more {
		display: block;
		min-height: 2.75rem;
		margin: 2rem auto;
		border: 0;
		border-radius: 999px;
		padding: 0.75rem 1.25rem;
		background: #1d4a31;
		color: white;
		font-weight: 800;
		cursor: pointer;
	}
	.load-more:disabled {
		opacity: 0.65;
		cursor: wait;
	}
	.load-more:focus-visible {
		outline: 3px solid #e6b85c;
		outline-offset: 3px;
	}
</style>
