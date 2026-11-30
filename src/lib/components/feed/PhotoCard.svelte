<script lang="ts">
	import AspectRatioBox from '#lib/components/ui/AspectRatioBox.svelte';
	import PhotoMetaOverlay from './PhotoMetaOverlay.svelte';
	import SkeletonCard from '#lib/components/ui/SkeletonCard.svelte';
	import type { PhotoItem } from '#lib/types/photos';
	import {
		getValidPhotoDimensions,
		PHOTO_CARD_ASPECT_HEIGHT,
		PHOTO_CARD_ASPECT_WIDTH
	} from './photoAspectRatio';

	interface Props {
		photo: PhotoItem;
		eager?: boolean;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { photo, eager = false, onOpen }: Props = $props();

	let loaded = $state(false);

	const dimensions = $derived(getValidPhotoDimensions(photo.source.dimensions));

	function openPhoto() {
		onOpen?.(photo);
	}
</script>

<article class="photo-card">
	<button
		type="button"
		class="photo-card__button"
		onclick={openPhoto}
		aria-label={`View ${photo.alt}`}
	>
		<AspectRatioBox width={PHOTO_CARD_ASPECT_WIDTH} height={PHOTO_CARD_ASPECT_HEIGHT}>
			{#if !loaded}
				<div class="card-skeleton">
					<SkeletonCard width={PHOTO_CARD_ASPECT_WIDTH} height={PHOTO_CARD_ASPECT_HEIGHT} />
				</div>
			{/if}
			<img
				class:loaded
				src={photo.source.largeUrl}
				srcset={`${photo.source.smallUrl} 320w, ${photo.source.mediumUrl} 640w, ${photo.source.largeUrl} 1024w`}
				sizes="(max-width: 640px) calc(100vw - 2rem), (max-width: 1100px) calc(50vw - 2rem), 340px"
				alt={photo.alt}
				width={dimensions.width}
				height={dimensions.height}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : 'auto'}
				decoding="async"
				onload={() => (loaded = true)}
				onerror={() => (loaded = true)}
			/>
			<PhotoMetaOverlay {photo} />
		</AspectRatioBox>
	</button>
</article>

<style>
	.photo-card {
		min-width: 0;
	}

	.photo-card__button {
		position: relative;
		display: block;
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 1.25rem;
		overflow: hidden;
		background: #172019;
		cursor: pointer;
		box-shadow: 0 18px 45px rgb(10 21 13 / 0.12);
		transition:
			transform 180ms ease,
			box-shadow 180ms ease;
	}

	.photo-card__button:hover {
		transform: translateY(-3px);
		box-shadow: 0 22px 55px rgb(10 21 13 / 0.18);
	}

	.photo-card__button:focus-visible {
		outline: 3px solid #e6b85c;
		outline-offset: 4px;
	}
	img {
		width: 100%;
		height: 100%;
		display: block;
		object-fit: cover;
		opacity: 0;
		transition: opacity 220ms ease;
	}

	img.loaded {
		opacity: 1;
	}

	.card-skeleton {
		position: absolute;
		inset: 0;
		z-index: 2;
	}

	.card-skeleton :global(.skeleton-card) {
		height: 100%;
	}

	@media (prefers-reduced-motion: reduce) {
		.photo-card__button {
			transition: none;
		}
	}
</style>
