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
		compact?: boolean;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { photo, eager = false, compact = false, onOpen }: Props = $props();

	let loaded = $state(false);

	const dimensions = $derived(getValidPhotoDimensions(photo.source.dimensions));

	function openPhoto() {
		onOpen?.(photo);
	}
</script>

<article class="photo-card" class:photo-card--compact={compact}>
	<button
		type="button"
		class="photo-card__button relative block w-full cursor-pointer overflow-hidden rounded-[1.25rem] border-0 bg-ink p-0 shadow-[0_18px_45px_rgb(10_21_13_/_0.12)] transition-[box-shadow] duration-160 hover:shadow-[0_22px_55px_rgb(10_21_13_/_0.18)] focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-3 motion-reduce:transition-none"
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
				sizes={compact
					? '(max-width: 699px) 50vw, (max-width: 1049px) 40vw, 30vw'
					: '(max-width: 640px) calc(100vw - 2rem), (max-width: 1100px) calc(50vw - 2rem), 340px'}
				alt={photo.alt}
				width={dimensions.width}
				height={dimensions.height}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : 'auto'}
				decoding="async"
				onload={() => (loaded = true)}
				onerror={() => (loaded = true)}
			/>
			<PhotoMetaOverlay {photo} {compact} />
		</AspectRatioBox>
	</button>
</article>

<style>
	.photo-card {
		min-width: 0;
	}
	.photo-card--compact {
		container-type: inline-size;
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

	.photo-card:not(.photo-card--compact) :global(.photo-card__button:hover .overlay),
	.photo-card:not(.photo-card--compact) :global(.photo-card__button:focus-visible .overlay) {
		background:
			linear-gradient(180deg, rgb(7 15 10 / 0.34), transparent 38%),
			linear-gradient(180deg, transparent 34%, rgb(7 15 10 / 0.88) 100%);
	}

	.photo-card:not(.photo-card--compact) :global(.overlay) {
		transition: background 150ms ease;
	}

	.photo-card--compact :global(.photo-card__button) {
		border-radius: 0;
		box-shadow: none;
		transform: none;
	}

	.photo-card--compact :global(.overlay) {
		transition: background 150ms ease;
	}

	.photo-card--compact :global(.photo-card__button:hover .overlay),
	.photo-card--compact :global(.photo-card__button:focus-visible .overlay) {
		background: linear-gradient(180deg, transparent 34%, rgb(7 15 10 / 0.88) 100%);
	}

	.photo-card--compact :global(.photo-card__button:hover .compact-taxon),
	.photo-card--compact :global(.photo-card__button:focus-visible .compact-taxon) {
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.photo-card :global(.overlay) {
			transition: none;
		}
	}
</style>
