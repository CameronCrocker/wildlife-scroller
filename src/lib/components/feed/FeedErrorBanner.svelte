<script lang="ts">
	interface Props {
		message: string;
		retryable?: boolean;
		onRetry: () => void;
	}

	let { message, retryable = true, onRetry }: Props = $props();
</script>

<section class="error-banner" role="alert">
	<p>{message}</p>
	{#if retryable}
		<button type="button" onclick={onRetry}>Try again</button>
	{/if}
</section>

<style>
	.error-banner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin: 1rem 0;
		padding: 1rem;
		border: 1px solid color-mix(in srgb, var(--color-clay) 35%, var(--color-clay-soft));
		border-radius: 1rem;
		background: var(--color-clay-soft);
		color: var(--color-clay);
	}
	.error-banner p {
		margin: 0;
	}
	button {
		flex: none;
		border: 0;
		border-radius: 999px;
		padding: 0.65rem 1rem;
		background: var(--color-clay);
		color: var(--color-on-photo);
		cursor: pointer;
	}
	button:focus-visible {
		outline: 3px solid var(--color-ochre);
		outline-offset: 3px;
	}
</style>
