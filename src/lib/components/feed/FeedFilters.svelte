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

<form
	class="mb-8 grid grid-cols-1 items-end gap-3 min-[701px]:grid-cols-[minmax(12rem,1fr)_minmax(10rem,0.45fr)_auto]"
	onsubmit={submit}
	role="search"
>
	<label class="grid gap-1.5">
		<span class="text-xs font-extrabold text-ink">Search wildlife</span>
		<input
			class="min-h-11 w-full rounded-xl border border-border bg-paper-surface px-3 py-2.5 text-ink shadow-sm transition-colors placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-2"
			type="search"
			bind:value={draftQuery}
			placeholder="Fox, heron, frog…"
		/>
	</label>
	<label class="grid gap-1.5">
		<span class="text-xs font-extrabold text-ink">Observation grade</span>
		<select
			class="min-h-11 w-full rounded-xl border border-border bg-paper-surface px-3 py-2.5 text-ink shadow-sm transition-colors focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-2"
			bind:value={draftQuality}
		>
			<option value="research">Research grade</option>
			<option value="needs_id">Needs identification</option>
			<option value="casual">Casual</option>
		</select>
	</label>
	<button
		class="min-h-11 cursor-pointer rounded-xl border-0 bg-forest px-4 py-2.5 font-extrabold text-white transition-colors hover:bg-forest/90 focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-2"
		type="submit"
	>
		Apply filters
	</button>
</form>
