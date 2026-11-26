<script lang="ts">
	import { tick } from 'svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';

	interface Props {
		photo: PhotoItem;
		hasPrevious?: boolean;
		hasNext?: boolean;
		onClose: () => void;
		onPrevious: () => void;
		onNext: () => void;
	}

	let {
		photo,
		hasPrevious = false,
		hasNext = false,
		onClose,
		onPrevious,
		onNext
	}: Props = $props();

	let closeButton: HTMLButtonElement;

	$effect(() => {
		const previouslyFocused =
			document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		void tick().then(() => closeButton?.focus());

		return () => {
			document.body.style.overflow = previousOverflow;
			previouslyFocused?.focus();
		};
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();
		} else if (event.key === 'ArrowLeft' && hasPrevious) {
			event.preventDefault();
			onPrevious();
		} else if (event.key === 'ArrowRight' && hasNext) {
			event.preventDefault();
			onNext();
		}
	}

	let loadedPhotoId = $state<number | null>(null);

	$effect(() => {
		loadedPhotoId = null;
		void photo.id;
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="lightbox"
	role="dialog"
	aria-modal="true"
	aria-label={`Photo details: ${photo.title}`}
	tabindex="-1"
>
	<button
		class="close"
		type="button"
		aria-label="Close photo"
		bind:this={closeButton}
		onclick={onClose}
	>
		<span aria-hidden="true">×</span>
	</button>

	{#if hasPrevious}
		<button
			class="direction previous"
			type="button"
			aria-label="Previous photo"
			onclick={onPrevious}
		>
			←
		</button>
	{/if}

	<div class="lightbox__content">
		<div class="media">
			{#if loadedPhotoId !== photo.id}
				<div class="media-loader" aria-label="Loading photo">
					<SkeletonCard width={4} height={3} />
				</div>
			{/if}
			<img
				class:loaded={loadedPhotoId === photo.id}
				src={photo.source.originalUrl}
				srcset={`${photo.source.smallUrl} 320w, ${photo.source.mediumUrl} 640w, ${photo.source.largeUrl} 1024w, ${photo.source.originalUrl} 2048w`}
				sizes="(max-width: 760px) calc(100vw - 2rem), calc(75vw - 4rem)"
				alt={photo.alt}
				decoding="async"
				onload={() => (loadedPhotoId = photo.id)}
				onerror={() => (loadedPhotoId = photo.id)}
			/>
		</div>

		<aside class="details">
			<p class="taxon">{photo.iconicTaxonName ?? 'Wildlife observation'}</p>
			<h2>{photo.title}</h2>
			{#if photo.speciesName && photo.speciesName !== photo.title}
				<p class="species"><em>{photo.speciesName}</em></p>
			{/if}
			{#if photo.locationName}<p>{photo.locationName}</p>{/if}
			{#if photo.observerName}<p>Observed by {photo.observerName}</p>
			{:else if photo.observerLogin}<p>Observed by @{photo.observerLogin}</p>{/if}
			{#if photo.description}<p>{photo.description}</p>{/if}
			{#if photo.source.licenceCode}<p class="licence">Licence: {photo.source.licenceCode}</p>{/if}
			<a href={photo.sourceUrl} target="_blank" rel="noreferrer">View on iNaturalist</a>
		</aside>
	</div>

	{#if hasNext}
		<button class="direction next" type="button" aria-label="Next photo" onclick={onNext}>→</button>
	{/if}
</div>

<style>
	.lightbox {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: grid;
		place-items: center;
		padding: 3.5rem;
		background: rgb(9 18 12 / 0.92);
		backdrop-filter: blur(14px);
	}
	.lightbox__content {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(15rem, 0.5fr);
		width: min(92vw, 70rem);
		max-height: calc(100vh - 7rem);
		overflow: hidden;
		border-radius: 1.25rem;
		background: #f4f1e8;
		box-shadow: 0 30px 90px rgb(0 0 0 / 0.35);
	}
	.media {
		position: relative;
		min-height: 24rem;
		display: grid;
		place-items: center;
		background: #111811;
	}
	.media-loader {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: grid;
		place-items: stretch;
	}
	.media-loader :global(.skeleton-card) {
		height: 100%;
		border-radius: 0;
	}
	.media img {
		width: 100%;
		height: 100%;
		max-height: calc(100vh - 7rem);
		display: block;
		object-fit: contain;
		opacity: 0;
		transition: opacity 180ms ease;
	}
	.media img.loaded {
		opacity: 1;
	}
	.details {
		overflow-y: auto;
		padding: clamp(1.25rem, 3vw, 2rem);
		color: #172019;
	}
	.details h2 {
		margin: 0.25rem 0 0.5rem;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(1.6rem, 3vw, 2.5rem);
	}
	.details p {
		line-height: 1.55;
	}
	.taxon {
		color: #58705e;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.species {
		color: #596153;
	}
	.licence {
		font-size: 0.82rem;
	}
	.details a {
		display: inline-block;
		margin-top: 0.5rem;
		color: #1d4a31;
		font-weight: 800;
	}
	.close,
	.direction {
		position: fixed;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid rgb(255 255 255 / 0.25);
		border-radius: 999px;
		background: rgb(20 31 22 / 0.78);
		color: white;
		font-size: 1.35rem;
		cursor: pointer;
		backdrop-filter: blur(12px);
	}
	.close {
		top: 1rem;
		right: 1rem;
	}
	.direction {
		top: 50%;
		transform: translateY(-50%);
	}
	.previous {
		left: 1rem;
	}
	.next {
		right: 1rem;
	}
	.close:focus-visible,
	.direction:focus-visible,
	a:focus-visible {
		outline: 3px solid #e6b85c;
		outline-offset: 3px;
	}
	@media (max-width: 760px) {
		.lightbox {
			padding: 3.25rem 0.75rem 0.75rem;
		}
		.lightbox__content {
			grid-template-columns: 1fr;
			width: 100%;
			max-height: calc(100vh - 4rem);
			overflow-y: auto;
		}
		.media {
			min-height: 18rem;
		}
		.media img {
			max-height: 58vh;
		}
		.details {
			overflow: visible;
		}
		.direction {
			top: auto;
			bottom: 1rem;
			transform: none;
		}
		.previous {
			left: 0.75rem;
		}
		.next {
			right: 0.75rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.lightbox {
			backdrop-filter: none;
		}
	}
</style>
