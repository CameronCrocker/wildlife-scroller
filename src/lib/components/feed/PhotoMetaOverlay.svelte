<script lang="ts">
	import TagPill from '#lib/components/ui/TagPill.svelte';
	import PhotoCaption from './PhotoCaption.svelte';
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

{#if compact}
	<div class="overlay overlay--compact">
		{#if photo.iconicTaxonName}
			<div class="compact-taxon">
				<TagPill label={photo.iconicTaxonName} tone="sage" />
			</div>
		{/if}
		<div class="copy copy--compact">
			<h2 title={primaryName}>{primaryName}</h2>
		</div>
	</div>
{:else}
	<div class="image-overlay">
		<div class="tags">
			{#if photo.iconicTaxonName}
				<TagPill label={photo.iconicTaxonName} tone="sage" />
			{/if}
		</div>
	</div>

	<PhotoCaption {photo} {primaryName} />
{/if}

<style>
	.image-overlay,
	.overlay {
		position: absolute;
		z-index: 3;
		display: flex;
		flex-direction: column;
		pointer-events: none;
	}

	.image-overlay {
		inset: 0 0 var(--photo-caption-height);
		padding: 0.75rem;
		background: linear-gradient(180deg, rgb(7 15 10 / 0.28), transparent 54%);
	}

	.overlay {
		inset: 0;
		justify-content: space-between;
		padding: 0.55rem;
		background: linear-gradient(180deg, transparent 44%, rgb(7 15 10 / 0.78) 100%);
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
	.overlay--compact .copy--compact h2 {
		margin: 0;
		color: var(--color-on-photo);
		font-size: clamp(0.9rem, 1.8vw, 1.05rem);
		font-weight: 800;
		line-height: 1.12;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 1;
		line-clamp: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.55);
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
