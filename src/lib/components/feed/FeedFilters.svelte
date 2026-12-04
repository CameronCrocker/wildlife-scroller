<script lang="ts">
	import type { FeedViewMode } from '#lib/types/feed';
	import type { QualityGrade } from '#lib/types/photos';
	import { untrack } from 'svelte';

	interface Props {
		query: string;
		qualityGrade: QualityGrade;
		viewMode: FeedViewMode;
		onApply: (query: string, qualityGrade: QualityGrade) => void;
		onViewModeChange: (viewMode: FeedViewMode) => void;
	}

	let {
		query = '',
		qualityGrade = 'research',
		viewMode,
		onApply,
		onViewModeChange
	}: Props = $props();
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
	<div class="flex min-h-11 items-center gap-2">
		<button
			class="min-h-11 cursor-pointer rounded-xl border-0 bg-forest px-4 py-2.5 font-extrabold text-white transition-colors hover:bg-forest/90 focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-2"
			type="submit"
		>
			Apply filters
		</button>
		<div
			class="flex rounded-xl border border-border bg-paper-surface p-0.5"
			role="group"
			aria-label="Feed view"
		>
			<button
				class="grid size-10 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-1 aria-pressed:bg-forest aria-pressed:text-white"
				type="button"
				aria-label="Normal view"
				aria-pressed={viewMode === 'normal'}
				title="Normal view"
				onclick={() => onViewModeChange('normal')}
			>
				<svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" class="size-5">
					<rect x="2" y="2" width="7" height="7" rx="1" />
					<rect x="11" y="2" width="7" height="7" rx="1" />
					<rect x="2" y="11" width="7" height="7" rx="1" />
					<rect x="11" y="11" width="7" height="7" rx="1" />
				</svg>
			</button>
			<button
				class="grid size-10 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-ochre focus-visible:outline-offset-1 aria-pressed:bg-forest aria-pressed:text-white"
				type="button"
				aria-label="Compact view"
				aria-pressed={viewMode === 'compact'}
				title="Compact view"
				onclick={() => onViewModeChange('compact')}
			>
				<svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" class="size-5">
					<rect x="1" y="1" width="5" height="5" rx="0.5" />
					<rect x="7.5" y="1" width="5" height="5" rx="0.5" />
					<rect x="14" y="1" width="5" height="5" rx="0.5" />
					<rect x="1" y="7.5" width="5" height="5" rx="0.5" />
					<rect x="7.5" y="7.5" width="5" height="5" rx="0.5" />
					<rect x="14" y="7.5" width="5" height="5" rx="0.5" />
					<rect x="1" y="14" width="5" height="5" rx="0.5" />
					<rect x="7.5" y="14" width="5" height="5" rx="0.5" />
					<rect x="14" y="14" width="5" height="5" rx="0.5" />
				</svg>
			</button>
		</div>
	</div>
</form>
