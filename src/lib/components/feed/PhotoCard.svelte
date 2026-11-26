<script lang="ts">
	import AspectRatioBox from '#lib/components/ui/AspectRatioBox.svelte';
	import PhotoMetaOverlay from './PhotoMetaOverlay.svelte';
	import type { PhotoItem } from '#lib/types/photos';

	interface Props {
		photo: PhotoItem;
		eager?: boolean;
		onOpen?: (photo: PhotoItem) => void;
	}

	let { photo, eager = false, onOpen }: Props = $props();

	const width = $derived(photo.source.dimensions?.width ?? 4);
	const height = $derived(photo.source.dimensions?.height ?? 3);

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
		<AspectRatioBox {width} {height}>
			<img
				src={photo.source.largeUrl}
				srcset={`${photo.source.smallUrl} 320w, ${photo.source.mediumUrl} 640w, ${photo.source.largeUrl} 1024w`}
				sizes="(max-width: 640px) calc(100vw - 2rem), (max-width: 1100px) calc(50vw - 2rem), 340px"
				alt={photo.alt}
				{width}
				{height}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : 'auto'}
				decoding="async"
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
	}

	@media (prefers-reduced-motion: reduce) {
		.photo-card__button {
			transition: none;
		}
	}
</style>
