<script lang="ts">
	import { formatConcertDate } from '#lib/dates.ts';
	import type { DiscoverEvent } from '#lib/server/serpapi.ts';

	let { event }: { event: DiscoverEvent } = $props();
</script>

<a
	href={event.ticketLink ?? event.link}
	target="_blank"
	rel="external noreferrer"
	class="w-45 shrink-0"
>
	{#if event.image}
		<img src={event.image} alt="" class="size-45 rounded-2xl object-cover" />
	{:else}
		<div class="size-45 rounded-2xl bg-muted"></div>
	{/if}

	<p class="mt-2 truncate font-semibold">{event.title}</p>
	<p class="text-xs font-semibold text-primary">
		{event.isoDate ? formatConcertDate(event.isoDate) : event.when}
	</p>
	<p class="truncate text-sm text-muted-foreground">{event.venue}</p>
</a>
