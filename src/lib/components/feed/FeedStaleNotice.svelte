<script lang="ts">
	interface Props {
		refreshing: boolean;
	}

	let { refreshing }: Props = $props();
</script>

<p class="stale-status" role="status">
	{refreshing
		? 'Showing previously loaded observations while refreshing.'
		: 'Showing previously loaded observations.'}
</p>

<style>
	.stale-status {
		margin: -1rem 0 1.5rem;
		color: var(--color-muted);
		font-size: 0.9rem;
	}
</style>
