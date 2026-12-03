<script lang="ts">
	interface Props {
		message: string;
	}

	let { message }: Props = $props();
	let dismissed = $state(false);
</script>

{#if !dismissed}
	<div class="photo-error" role="alert">
		<svg
			class="photo-error-icon"
			aria-hidden="true"
			focusable="false"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="12" cy="6.25" r="1.75" />
			<path
				d="M12 8v1m-1.5-3.5L9 4m4.5 1.5L15 4M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0v-5ZM8 11H5l-1.5-1.5M8 14H4.5M8 17l-3 1.5M16 11h3l1.5-1.5M16 14h3.5M16 17l3 1.5"
			/>
		</svg>
		<p>{message}</p>
		<button
			class="dismiss-button"
			type="button"
			aria-label="Dismiss error"
			onclick={() => (dismissed = true)}
		>
			<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
				<path d="m7 7 10 10M17 7 7 17" />
			</svg>
		</button>
	</div>
{/if}

<style>
	.photo-error {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: -1rem 0 1.5rem;
		border: 1px solid color-mix(in srgb, var(--color-clay) 35%, var(--color-clay-soft));
		border-radius: 0.9rem;
		padding: 0.9rem 1rem;
		background: var(--color-clay-soft);
		color: var(--color-clay);
		font-weight: 700;
	}
	.photo-error-icon {
		flex: none;
		width: 2rem;
		height: 2rem;
	}
	.dismiss-button {
		display: grid;
		flex: none;
		width: 2rem;
		height: 2rem;
		margin-right: -0.4rem;
		place-items: center;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.dismiss-button:hover {
		background: color-mix(in srgb, var(--color-clay) 10%, transparent);
	}
	.dismiss-button:focus-visible {
		outline: 3px solid var(--color-ochre);
		outline-offset: 2px;
	}
	.dismiss-button svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.8;
	}
	p {
		flex: 1;
		margin: 0;
		line-height: 1.5;
	}
</style>
