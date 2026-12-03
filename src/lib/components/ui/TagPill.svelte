<script lang="ts">
	interface Props {
		label: string;
		tone?: 'sage' | 'blue' | 'amber';
	}

	let { label, tone = 'sage' }: Props = $props();
</script>

<span class="tag tag--{tone}">{label}</span>

<style>
	.tag {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 1.5rem;
		padding: 0.25rem 0.55rem;
		border: 1px solid rgb(255 255 255 / 0.14);
		border-radius: 999px;
		font-size: 0.72rem;
		font-weight: 750;
		line-height: 1;
		letter-spacing: 0.02em;
		backdrop-filter: blur(12px);
	}

	.tag--sage {
		background: var(--color-forest-glass);
		color: var(--color-on-photo);
	}
	.tag--blue {
		background: var(--color-river-glass);
		color: var(--color-on-photo);
	}
	.tag--amber {
		background: var(--color-ochre-glass);
		color: var(--color-on-ochre);
	}
</style>
