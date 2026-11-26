<script lang="ts">
	import type { QualityGrade } from '#lib/types/photos';
	import { untrack } from 'svelte';

	interface Props {
		query: string;
		qualityGrade: QualityGrade;
		onApply: (query: string, qualityGrade: QualityGrade) => void;
	}

	let { query = '', qualityGrade = 'research', onApply }: Props = $props();
	let draftQuery = $state(untrack(() => query));
	let draftQuality = $state<QualityGrade>(untrack(() => qualityGrade));

	$effect(() => {
		draftQuery = query;
		draftQuality = qualityGrade;
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onApply(draftQuery.trim(), draftQuality);
	}
</script>

<form class="filters" onsubmit={submit} role="search">
	<label>
		<span>Search wildlife</span>
		<input type="search" bind:value={draftQuery} placeholder="Fox, heron, frog…" />
	</label>
	<label>
		<span>Observation grade</span>
		<select bind:value={draftQuality}>
			<option value="research">Research grade</option>
			<option value="needs_id">Needs identification</option>
			<option value="casual">Casual</option>
		</select>
	</label>
	<button type="submit">Apply filters</button>
</form>

<style>
	.filters {
		display: grid;
		grid-template-columns: minmax(12rem, 1fr) minmax(10rem, 0.45fr) auto;
		gap: 0.75rem;
		align-items: end;
		margin-bottom: 2rem;
	}
	label {
		display: grid;
		gap: 0.4rem;
	}
	label span {
		font-size: 0.78rem;
		font-weight: 800;
	}
	input,
	select {
		width: 100%;
		min-height: 2.75rem;
		border: 1px solid #bbc1b3;
		border-radius: 0.75rem;
		background: #fffdf7;
		padding: 0.65rem 0.75rem;
		color: #172019;
	}
	button {
		min-height: 2.75rem;
		border: 0;
		border-radius: 0.75rem;
		padding: 0.65rem 1rem;
		background: #1d4a31;
		color: white;
		font-weight: 800;
		cursor: pointer;
	}
	input:focus-visible,
	select:focus-visible,
	button:focus-visible {
		outline: 3px solid #e6b85c;
		outline-offset: 3px;
	}
	@media (max-width: 700px) {
		.filters {
			grid-template-columns: 1fr;
		}
	}
</style>
