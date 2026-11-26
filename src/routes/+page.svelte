<script lang="ts">
	import type { PageProps } from './$types';
	import { browser } from '$app/env';
	import { untrack } from 'svelte';
	import FeedFilters from '#lib/components/feed/FeedFilters.svelte';
	import FeedErrorBanner from '#lib/components/feed/FeedErrorBanner.svelte';
	import FeedSentinel from '#lib/components/feed/FeedSentinel.svelte';
	import VirtualGrid from '#lib/components/feed/VirtualGrid.svelte';
	import { FeedController } from '#lib/state/feed.svelte';
	import type { PhotoItem, QualityGrade } from '#lib/types/photos';
	import PhotoLightbox from '#lib/components/lightbox/PhotoLightbox.svelte';

	let { data }: PageProps = $props();
	const initialData = untrack(() => data);
	let query = $state(initialData.filters.q ?? '');
	let qualityGrade = $state<QualityGrade>(initialData.filters.qualityGrade ?? 'research');
	const feed = new FeedController({ perPage: 30, filters: initialData.filters });
	feed.hydrate(initialData.initial);

	if (initialData.initialError) {
		feed.status = 'error';
		feed.error = initialData.initialError;
	}

	function applyFilters(nextQuery: string, nextQualityGrade: QualityGrade) {
		query = nextQuery;
		qualityGrade = nextQualityGrade;
		const url = new URL(window.location.href);
		if (nextQuery) url.searchParams.set('q', nextQuery);
		else url.searchParams.delete('q');
		url.searchParams.set('qualityGrade', nextQualityGrade);
		window.history.pushState({}, '', url);
		void feed.setFilters({ q: nextQuery || undefined, qualityGrade: nextQualityGrade });
	}

	$effect(() => {
		if (!browser) return;

		const syncUrlState = () => {
			const url = new URL(window.location.href);
			const nextQuery = url.searchParams.get('q')?.trim() ?? '';
			const nextQuality = (url.searchParams.get('qualityGrade') ?? 'research') as QualityGrade;
			const photoParam = url.searchParams.get('photo');
			const nextPhotoId = photoParam && /^\d+$/.test(photoParam) ? Number(photoParam) : null;

			query = nextQuery;
			qualityGrade = nextQuality;
			selectedPhotoId = nextPhotoId;
			const filtersChanged =
				(nextQuery || undefined) !== (feed.filters.q ?? undefined) ||
				nextQuality !== (feed.filters.qualityGrade ?? 'research');
			if (filtersChanged) {
				void feed.setFilters({ q: nextQuery || undefined, qualityGrade: nextQuality });
			}
		};

		syncUrlState();
		window.addEventListener('popstate', syncUrlState);
		return () => window.removeEventListener('popstate', syncUrlState);
	});

	let selectedPhotoId = $state<number | null>(null);
	const activePhotoIndex = $derived(
		selectedPhotoId === null
			? -1
			: feed.items.findIndex((photo: PhotoItem) => photo.id === selectedPhotoId)
	);
	const activePhoto = $derived(activePhotoIndex >= 0 ? feed.items[activePhotoIndex] : null);

	function setPhotoUrl(photoId: number | null) {
		const url = new URL(window.location.href);
		if (photoId === null) url.searchParams.delete('photo');
		else url.searchParams.set('photo', String(photoId));
		window.history.pushState({}, '', url);
		selectedPhotoId = photoId;
	}

	function openPhoto(photoId: number) {
		setPhotoUrl(photoId);
	}

	function closePhoto() {
		setPhotoUrl(null);
	}

	function previousPhoto() {
		if (activePhotoIndex > 0) setPhotoUrl(feed.items[activePhotoIndex - 1].id);
	}

	function nextPhoto() {
		if (activePhotoIndex >= 0 && activePhotoIndex < feed.items.length - 1) {
			setPhotoUrl(feed.items[activePhotoIndex + 1].id);
		}
	}
</script>

<main>
	<header>
		<p class="eyebrow">Field journal</p>
		<h1>Wildlife Scroller</h1>
		<p class="intro">Small moments from the wild, collected in an endless visual journal.</p>
	</header>

	<FeedFilters {query} {qualityGrade} onApply={applyFilters} />

	{#if feed.status === 'error' && feed.error}
		<FeedErrorBanner message={feed.error} onRetry={() => feed.retry()} />
	{/if}

	<VirtualGrid
		items={feed.items}
		loadingCount={feed.status === 'loading' && feed.items.length === 0 ? 30 : 0}
		onOpen={(photo) => openPhoto(photo.id)}
	/>

	<FeedSentinel
		disabled={!feed.hasMore || feed.status === 'loading'}
		onVisible={() => void feed.loadMore()}
	/>

	{#if feed.hasMore}
		<button
			class="load-more"
			type="button"
			disabled={feed.status === 'loading'}
			onclick={() => feed.loadMore()}
		>
			{feed.status === 'loading' ? 'Loading…' : 'Load more'}
		</button>
	{/if}

	{#if activePhoto}
		<PhotoLightbox
			photo={activePhoto}
			hasPrevious={activePhotoIndex > 0}
			hasNext={activePhotoIndex >= 0 && activePhotoIndex < feed.items.length - 1}
			onClose={closePhoto}
			onPrevious={previousPhoto}
			onNext={nextPhoto}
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
