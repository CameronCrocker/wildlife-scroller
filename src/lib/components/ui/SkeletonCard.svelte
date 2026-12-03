<script lang="ts">
	interface Props {
		width?: number;
		height?: number;
	}

	let { width = 4, height = 3 }: Props = $props();
	const aspectRatio = $derived(width > 0 && height > 0 ? `${width} / ${height}` : '4 / 3');
</script>

<div class="skeleton-card" style:aspect-ratio={aspectRatio} aria-hidden="true">
	<div class="skeleton-line skeleton-line--title"></div>
	<div class="skeleton-line skeleton-line--meta"></div>
</div>

<style>
	.skeleton-card {
		position: relative;
		width: 100%;
		overflow: hidden;
		border-radius: 1.25rem;
		background:
			linear-gradient(110deg, transparent 30%, rgb(255 255 255 / 0.08) 50%, transparent 70%),
			var(--color-ink);
		background-size: 200% 100%;
		animation: shimmer 1.8s linear infinite;
	}

	.skeleton-line {
		position: absolute;
		left: 1rem;
		height: 0.65rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.12);
	}

	.skeleton-line--title {
		bottom: 2.3rem;
		width: 48%;
	}
	.skeleton-line--meta {
		bottom: 1.15rem;
		width: 32%;
	}

	@keyframes shimmer {
		to {
			background-position: -200% 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.skeleton-card {
			animation: none;
		}
	}
</style>
