<script lang="ts">
	import { MONTHS } from '#lib/dates.ts';
	import type { DiscoverEvent } from '#lib/server/serpapi.ts';

	let { event, reason = null }: { event: DiscoverEvent; reason?: string | null } = $props();

	let dateParts = $derived(event.isoDate ? event.isoDate.split('-') : null);
	let time = $derived(event.when.split(', ').pop());
</script>

<a
	href={event.ticketLink ?? event.link}
	target="_blank"
	rel="external noreferrer"
	class="flex items-center gap-3.5 rounded-2xl bg-card p-3"
>
	<div class="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-muted">
		{#if dateParts}
			<span class="text-xs font-semibold text-primary">
				{MONTHS[Number(dateParts[1]) - 1]}
			</span>
			<span class="text-xl leading-tight font-bold">{Number(dateParts[2])}</span>
		{:else}
			<span class="text-xs font-semibold text-muted-foreground">TBA</span>
		{/if}
	</div>

	<div class="min-w-0 flex-1">
		<p class="truncate font-semibold">{event.title}</p>
		{#if reason}<p class="truncate text-xs font-medium text-primary">{reason}</p>{/if}
		<p class="truncate text-sm text-muted-foreground">
			{#if event.venue}{event.venue} ·{/if}
			{time}
		</p>
	</div>

	{#if event.image}
		<img src={event.image} alt="" class="size-14 shrink-0 rounded-xl object-cover" />
	{:else}
		<div class="size-14 shrink-0 rounded-xl bg-muted"></div>
	{/if}
</a>
