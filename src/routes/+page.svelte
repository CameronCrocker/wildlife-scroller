<script lang="ts">
	import PhotoCard from '#lib/components/feed/PhotoCard.svelte';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	let selectedName = $state('');

	const heron: PhotoItem = {
		id: 417042684,
		uuid: '18018a7d-2006-47eb-aad9-875998d52353',
		photoId: 768150955,
		observedAt: null,
		title: 'Grey Heron',
		alt: 'Grey Heron standing beside calm water',
		description: null,
		locationName: 'Calp, Alicante, Spain',
		latitude: null,
		longitude: null,
		speciesName: 'Ardea cinerea',
		commonName: 'Grey Heron',
		iconicTaxonName: 'Aves',
		observerName: 'Bas van Hulst-Kuiper',
		observerLogin: 'basvanhulst-kuiper',
		sourceUrl: 'https://www.inaturalist.org/observations/417042684',
		source: {
			photoId: 768150955,
			licenceCode: 'cc-by-nc',
			originalUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/original.jpg',
			squareUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/square.jpg',
			smallUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/small.jpg',
			mediumUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/medium.jpg',
			largeUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/large.jpg',
			attribution: '(c) Bas van Hulst-Kuiper, some rights reserved (CC BY-NC)',
			dimensions: { width: 2048, height: 1365 }
		}
	};

	const frog: PhotoItem = {
		id: 417042553,
		uuid: 'e570fc8e-89e2-4896-88fe-0de04383420d',
		photoId: 768150646,
		observedAt: null,
		title: 'Iberian Green Frog',
		alt: 'Iberian Green Frog resting in vegetation',
		description: null,
		locationName: 'Murcia, Spain',
		latitude: null,
		longitude: null,
		speciesName: 'Pelophylax perezi',
		commonName: 'Iberian Green Frog',
		iconicTaxonName: 'Amphibia',
		observerName: null,
		observerLogin: 'elenapalkaflores',
		sourceUrl: 'https://www.inaturalist.org/observations/417042553',
		source: {
			photoId: 768150646,
			licenceCode: 'cc-by-nc',
			originalUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150646/original.jpg',
			squareUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150646/square.jpg',
			smallUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150646/small.jpg',
			mediumUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150646/medium.jpg',
			largeUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150646/large.jpg',
			attribution: '(c) Elena Palka Flores, some rights reserved (CC BY-NC)',
			dimensions: { width: 2048, height: 1365 }
		}
	};

	const secondHeron: PhotoItem = {
		...heron,
		id: 417042685,
		uuid: 'review-heron',
		title: 'Waterbird at dusk',
		alt: 'Grey Heron in warm evening light'
	};
	const photos = [heron, frog, secondHeron];
</script>

<!-- TEMPORARY: Checkpoint 3 visual review showcase. Remove before Checkpoint 4. -->
<main>
	<header>
		<p class="eyebrow">Field journal · 26 November</p>
		<h1>Wildlife Scroller</h1>
		<p class="intro">Small moments from the wild, collected in an endless visual journal.</p>
	</header>

	<section class="review-grid" aria-label="Component review gallery">
		{#each photos as photo, index}
			<PhotoCard
				{photo}
				eager={index === 0}
				onOpen={(selected) => (selectedName = selected.title)}
			/>
		{/each}
		<SkeletonCard width={4} height={3} />
	</section>

	{#if selectedName}
		<p class="selection" aria-live="polite">Selected: {selectedName}</p>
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
	.review-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(0.75rem, 2vw, 1.25rem);
	}
	.selection {
		position: fixed;
		right: 1rem;
		bottom: 1rem;
		margin: 0;
		padding: 0.75rem 1rem;
		border-radius: 999px;
		background: #172019;
		color: white;
	}

	@media (max-width: 850px) {
		.review-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 560px) {
		.review-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
