<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		width: number;
		height: number;
		className?: string;
		children?: Snippet;
	}

	let { width, height, className = '', children }: Props = $props();

	const aspectRatio = $derived(width > 0 && height > 0 ? `${width} / ${height}` : '4 / 3');
</script>

<div class="aspect-ratio-box {className}" style:aspect-ratio={aspectRatio}>
	{@render children?.()}
</div>

<style>
	.aspect-ratio-box {
		position: relative;
		display: block;
		width: 100%;
		overflow: hidden;
	}
</style>
