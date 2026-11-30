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
		border: 1px solid #d9a69c;
		border-radius: 1rem;
		background: #fff2ed;
		color: #732f24;
	}
	.error-banner p {
		margin: 0;
	}
	button {
		flex: none;
		border: 0;
		border-radius: 999px;
		padding: 0.65rem 1rem;
		background: #732f24;
		color: white;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 3px solid #e6b85c;
		outline-offset: 3px;
	}
</style>
