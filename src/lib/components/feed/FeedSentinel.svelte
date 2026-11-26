<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		disabled?: boolean;
		ariaLabel?: string;
		onVisible: () => void;
		children?: Snippet;
	}

	let {
		disabled = false,
		ariaLabel = 'Load more wildlife observations',
		onVisible,
		children
	}: Props = $props();
	let sentinel: HTMLDivElement;

	$effect(() => {
		if (disabled || !sentinel) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) onVisible();
			},
			{ rootMargin: '600px 0px' }
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	});
</script>

<div class="sentinel" bind:this={sentinel} aria-label={ariaLabel}>
	{@render children?.()}
</div>

<style>
	.sentinel {
		min-height: 1px;
		width: 100%;
	}
</style>
