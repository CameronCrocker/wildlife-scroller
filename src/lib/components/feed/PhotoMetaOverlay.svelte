<script lang="ts">
	import TagPill from '#lib/components/ui/TagPill.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		photo: PhotoItem;
		compact?: boolean;
	}

	let { photo, compact = false }: Props = $props();
</script>

<div class="overlay">
	{#if compact}
		{#if photo.commonName || photo.speciesName}
			<div class="copy">
				<h2>{photo.commonName ?? photo.speciesName}</h2>
			</div>
		{/if}
	{:else}
		<div class="tags">
			{#if photo.iconicTaxonName}
				<TagPill label={photo.iconicTaxonName} tone="sage" />
			{/if}
			{#if photo.locationName}
				<TagPill label={photo.locationName} tone="blue" />
			{/if}
		</div>

		<div class="copy">
			<h2>{photo.title}</h2>
			{#if photo.speciesName && photo.speciesName !== photo.title}
				<p><em>{photo.speciesName}</em></p>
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
		padding: 0.85rem;
		background: linear-gradient(180deg, rgb(7 15 10 / 0.2), transparent 45%, rgb(7 15 10 / 0.82));
		pointer-events: none;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.copy {
		color: var(--color-on-photo);
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.55);
	}
	.copy h2 {
		margin: 0;
		font-size: clamp(1.05rem, 2vw, 1.35rem);
		line-height: 1.1;
	}
	.copy p {
		margin: 0.35rem 0 0;
		font-size: 0.82rem;
		opacity: 0.88;
	}
</style>
