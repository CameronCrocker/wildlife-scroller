<script lang="ts">
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		photo: PhotoItem;
		primaryName: string;
	}

	let { photo, primaryName }: Props = $props();
	const speciesName = $derived(photo.speciesName?.trim());
	const locationName = $derived(photo.locationName?.trim());
</script>

<div class="caption">
	<h2 class="primary" title={primaryName}>{primaryName}</h2>
	{#if speciesName && speciesName !== primaryName && speciesName !== photo.title.trim()}
		<p class="species" title={speciesName}><em>{speciesName}</em></p>
	{/if}
	{#if locationName}
		<p class="location" title={locationName}>{locationName}</p>
	{/if}
</div>

<style>
	.caption {
		position: relative;
		z-index: 1;
		display: grid;
		height: var(--photo-caption-height);
		grid-template-areas:
			'primary'
			'species'
			'location';
		grid-template-rows: minmax(3rem, auto) 1rem 1rem;
		gap: 0.15rem;
		overflow: hidden;
		padding: 0.6rem 0.875rem;
		background: var(--color-paper-surface);
		color: var(--color-ink);
	}

	.caption h2 {
		grid-area: primary;
		display: -webkit-box;
		overflow: hidden;
		margin: 0;
		font-size: clamp(1.125rem, 1.45vw, 1.3rem);
		font-weight: 800;
		line-height: 1.12;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.caption p {
		overflow: hidden;
		margin: 0;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.species {
		grid-area: species;
		color: var(--color-muted);
		font-size: 0.8125rem;
		line-height: 1.2;
	}

	.location {
		grid-area: location;
		color: var(--color-sage);
		font-size: 0.75rem;
		line-height: 1.2;
	}

	@container (max-width: 20rem) {
		.location {
			display: none;
		}
	}

	@container (max-width: 17rem) {
		.species {
			display: none;
		}
	}
</style>
