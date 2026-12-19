<script lang="ts">
	import { resolve } from '$app/paths';
	import { CaretRightIcon, MusicNotesIcon } from 'phosphor-svelte';
	import { formatConcertDate } from '#lib/dates.ts';
	import type { ConcertSummary } from '#lib/types.ts';

	let { concert }: { concert: ConcertSummary } = $props();
</script>

<a
	href={resolve('/concerts/[id]', { id: concert.id })}
	class="flex items-center gap-4 rounded-2xl bg-card p-3"
>
	{#if concert.photoUrl}
		<img src={concert.photoUrl} alt="" class="size-16 shrink-0 rounded-xl object-cover" />
	{:else}
		<div
			class="flex size-16 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"
		>
			<MusicNotesIcon class="size-6" />
		</div>
	{/if}

	<div class="min-w-0 flex-1">
		<p class="text-xs font-semibold tracking-wide text-primary">
			{formatConcertDate(concert.date)}
		</p>
		<p class="truncate text-lg font-semibold">{concert.artist}</p>
		<p class="truncate text-sm text-muted-foreground">{concert.venue} · {concert.city}</p>
	</div>

	<CaretRightIcon class="size-5 shrink-0 text-muted-foreground" />
</a>
