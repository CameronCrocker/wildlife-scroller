<script lang="ts">
	import TagPill from '#lib/components/ui/TagPill.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		photo: PhotoItem;
		compact?: boolean;
	}

	let { photo, compact = false }: Props = $props();
	const primaryName = $derived(
		photo.commonName?.trim() ||
			photo.speciesName?.trim() ||
			photo.iconicTaxonName?.trim() ||
			photo.title
	);
</script>

<div class="overlay" class:overlay--compact={compact}>
	{#if compact}
		{#if photo.iconicTaxonName}
			<div class="compact-taxon">
				<TagPill label={photo.iconicTaxonName} tone="sage" />
			</div>
		{/if}
		<div class="copy copy--compact">
			<h2 title={primaryName}>{primaryName}</h2>
		</div>
	{:else}
		<div class="tags">
			{#if photo.iconicTaxonName}
				<TagPill label={photo.iconicTaxonName} tone="sage" />
			{/if}
		</div>

		<div class="copy">
			<h2 title={primaryName}>{primaryName}</h2>
			{#if photo.speciesName?.trim() &&
				photo.speciesName !== primaryName &&
				photo.speciesName !== photo.title}
				<p class="species"><em>{photo.speciesName}</em></p>
			{/if}
			{#if photo.locationName?.trim()}
				<p class="location">{photo.locationName}</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 0.95rem;
		background:
			linear-gradient(180deg, rgb(7 15 10 / 0.28), transparent 38%),
			linear-gradient(180deg, transparent 38%, rgb(7 15 10 / 0.72) 100%);
		pointer-events: none;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.compact-taxon {
		align-self: flex-start;
		opacity: 0;
		transition: opacity 150ms ease;
	}
	.copy {
		color: var(--color-on-photo);
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.55);
	}
	.copy h2 {
		margin: 0;
		font-size: clamp(1.125rem, 2vw, 1.375rem);
		font-weight: 800;
		line-height: 1.12;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
	}
	.copy p {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.species {
		margin: 0.3rem 0 0;
		font-size: 0.875rem;
		opacity: 0.92;
	}
	.location {
		margin: 0.32rem 0 0;
		color: var(--color-paper-surface);
		font-size: 0.75rem;
		opacity: 0.86;
	}
	.overlay--compact {
		padding: 0.55rem;
		background: linear-gradient(180deg, transparent 44%, rgb(7 15 10 / 0.78) 100%);
	}
	.copy--compact h2 {
		font-size: clamp(0.9rem, 1.8vw, 1.05rem);
		-webkit-line-clamp: 1;
		line-clamp: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@container (max-width: 12rem) {
		.compact-taxon {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.compact-taxon {
			transition: none;
		}
	}
</style>
