<script lang="ts">
	import { tick } from 'svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';

	interface Props {
		photo: PhotoItem;
		previousPhoto?: PhotoItem | null;
		nextPhoto?: PhotoItem | null;
		hasPrevious?: boolean;
		hasNext?: boolean;
		onClose: () => void;
		onPrevious: () => void;
		onNext: () => void;
	}

	let {
		photo,
		previousPhoto = null,
		nextPhoto = null,
		hasPrevious = false,
		hasNext = false,
		onClose,
		onPrevious,
		onNext
	}: Props = $props();

	let closeButton: HTMLButtonElement;
	let loadedPhotoId = $state<number | null>(null);
	let failedPhotoId = $state<number | null>(null);
	let retryingPhotoId = $state<number | null>(null);
	let retryAttempt = $state(0);
	let decodeRequest = 0;
	const decodedPhotoUrls = new Set<string>();
	const decodedPhotoCacheLimit = 3;

	const lightboxImageSizes = '(max-width: 760px) calc(100vw - 2rem), calc(75vw - 4rem)';

	function rememberDecodedPhoto(url: string): void {
		decodedPhotoUrls.delete(url);
		decodedPhotoUrls.add(url);

		if (decodedPhotoUrls.size > decodedPhotoCacheLimit) {
			const oldestUrl = decodedPhotoUrls.values().next().value;
			if (oldestUrl !== undefined) decodedPhotoUrls.delete(oldestUrl);
		}
	}

	function hasDecodedPhoto(url: string): boolean {
		if (!decodedPhotoUrls.has(url)) return false;
		rememberDecodedPhoto(url);
		return true;
	}

	function imageSrcset(item: PhotoItem): string {
		return `${item.source.smallUrl} 320w, ${item.source.mediumUrl} 640w, ${item.source.largeUrl} 1024w, ${item.source.originalUrl} 2048w`;
	}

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

	$effect(() => {
		const sourceUrl = photo.source.originalUrl;
		loadedPhotoId = hasDecodedPhoto(sourceUrl) ? photo.id : null;
		failedPhotoId = null;
		retryingPhotoId = null;
		decodeRequest += 1;
		void photo.id;
		void sourceUrl;

		return () => {
			decodeRequest += 1;
		};
	});

	$effect(() => {
		const candidates = [previousPhoto, nextPhoto].filter(
			(item): item is PhotoItem => item !== null && item.id !== photo.id
		);
		const uniqueCandidates = [...new Map(candidates.map((item) => [item.id, item])).values()];
		const preloadedImages = uniqueCandidates.map((item) => {
			const image = new Image();
			image.decoding = 'async';
			image.loading = 'eager';
			image.fetchPriority = 'low';
			image.sizes = lightboxImageSizes;
			image.srcset = imageSrcset(item);
			image.src = item.source.originalUrl;
			return image;
		});

		return () => {
			for (const image of preloadedImages) {
				image.removeAttribute('srcset');
				image.removeAttribute('src');
			}
		};
	});

	async function handleImageLoad(image: HTMLImageElement, photoId: number): Promise<void> {
		const request = ++decodeRequest;
		try {
			await image.decode();
		} catch {
			if (request === decodeRequest && photo.id === photoId) {
				decodedPhotoUrls.delete(photo.source.originalUrl);
				loadedPhotoId = null;
				failedPhotoId = photoId;
				retryingPhotoId = null;
			}
			return;
		}

		if (request === decodeRequest && photo.id === photoId) {
			rememberDecodedPhoto(photo.source.originalUrl);
			loadedPhotoId = photoId;
			retryingPhotoId = null;
		}
	}

	function handleImageError(photoId: number): void {
		decodeRequest += 1;
		if (photo.id === photoId) {
			decodedPhotoUrls.delete(photo.source.originalUrl);
			loadedPhotoId = null;
			failedPhotoId = photoId;
			retryingPhotoId = null;
		}
	}

	function retryImage(): void {
		if (failedPhotoId !== photo.id || retryingPhotoId === photo.id) return;
		failedPhotoId = null;
		retryingPhotoId = photo.id;
		loadedPhotoId = null;
		decodeRequest += 1;
		retryAttempt += 1;
	}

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
			{#if loadedPhotoId !== photo.id && failedPhotoId !== photo.id}
				<div class="media-loader" aria-label="Loading photo">
					<SkeletonCard width={4} height={3} />
				</div>
			{/if}
			{#key retryAttempt}
				<img
					class:loaded={loadedPhotoId === photo.id}
					src={photo.source.originalUrl}
					srcset={imageSrcset(photo)}
					sizes={lightboxImageSizes}
					alt={photo.alt}
					decoding="async"
					fetchpriority="high"
					onload={(event) => {
						if (event.currentTarget instanceof HTMLImageElement) {
							void handleImageLoad(event.currentTarget, photo.id);
						}
					}}
					onerror={() => handleImageError(photo.id)}
				/>
			{/key}
			{#if failedPhotoId === photo.id || retryingPhotoId === photo.id}
				<div class="media-error" role={retryingPhotoId === photo.id ? 'status' : 'alert'}>
					<button
						class="media-retry"
						type="button"
						aria-disabled={retryingPhotoId === photo.id}
						onclick={retryImage}
					>
						<svg
							class:spinning={retryingPhotoId === photo.id}
							aria-hidden="true"
							focusable="false"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M20 7v5h-5" />
							<path d="M20 12a8 8 0 0 0-14.9-4M4 17v-5h5" />
							<path d="M4 12a8 8 0 0 0 14.9 4" />
						</svg>
						<span>
							{retryingPhotoId === photo.id
								? 'Retrying photo…'
								: 'This photo could not be loaded. Click to retry'}
						</span>
					</button>
				</div>
			{/if}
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
		background: var(--color-paper);
		box-shadow: 0 30px 90px rgb(0 0 0 / 0.35);
	}
	.media {
		position: relative;
		min-height: 24rem;
		display: grid;
		place-items: center;
		background: var(--color-ink);
	}
	.media-loader {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: grid;
		place-items: stretch;
	}
	.media-error {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: grid;
		place-items: center;
		padding: 1rem;
	}
	.media-retry {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		max-width: min(100%, 25rem);
		border: 1px solid color-mix(in srgb, var(--color-ink) 18%, transparent);
		border-radius: 1rem;
		padding: 0.9rem 1.1rem;
		background: var(--color-paper);
		color: var(--color-ink);
		font: inherit;
		font-weight: 700;
		line-height: 1.45;
		text-align: left;
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.28);
		cursor: pointer;
		transition:
			background-color 150ms ease,
			transform 150ms ease;
	}
	.media-retry:hover:not([aria-disabled='true']) {
		transform: translateY(-1px);
		background: var(--color-paper-surface);
	}
	.media-retry:focus-visible {
		outline: 3px solid var(--color-ochre);
		outline-offset: 3px;
	}
	.media-retry[aria-disabled='true'] {
		opacity: 0.9;
		cursor: wait;
	}
	.media-retry svg {
		flex: none;
		width: 1.3rem;
		height: 1.3rem;
		color: var(--color-forest);
	}
	.media-retry svg.spinning {
		animation: spin 900ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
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
		color: var(--color-ink);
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
		color: var(--color-sage);
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.species {
		color: var(--color-muted);
	}
	.licence {
		font-size: 0.82rem;
	}
	.details a {
		display: inline-block;
		margin-top: 0.5rem;
		color: var(--color-forest);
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
		color: var(--color-on-photo);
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
		outline: 3px solid var(--color-ochre);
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
		.media-retry,
		.media-retry svg.spinning {
			transition: none;
			animation: none;
		}
	}
</style>
