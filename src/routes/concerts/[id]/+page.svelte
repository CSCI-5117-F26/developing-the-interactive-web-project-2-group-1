<script lang="ts">
	import { resolve } from '$app/paths';
	import { ChevronLeft, MapPin } from '@lucide/svelte';
	import { formatConcertDate } from '#lib/dates.ts';

	let { data } = $props();
	let concert = $derived(data.concert);

	function timesSeenText(count: number) {
		let suffix = 'th';
		if (count % 10 === 1 && count % 100 !== 11) {
			suffix = 'st';
		} else if (count % 10 === 2 && count % 100 !== 12) {
			suffix = 'nd';
		} else if (count % 10 === 3 && count % 100 !== 13) {
			suffix = 'rd';
		}
		return count + suffix + ' time seeing them';
	}
</script>

<div class="mx-auto max-w-md">
	<div class="relative h-72">
		{#if concert.photoUrls.length > 0}
			<img src={concert.photoUrls[0]} alt="" class="h-full w-full object-cover" />
			<div
				class="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-background"
			></div>
		{:else}
			<div class="absolute inset-0 bg-linear-to-b from-primary/30 to-background"></div>
		{/if}

		<a
			href={resolve('/concerts')}
			aria-label="Back to concerts"
			class="absolute top-4 left-4 flex size-10 items-center justify-center rounded-full bg-black/40"
		>
			<ChevronLeft class="size-6" />
		</a>
		<button class="absolute top-4 right-4 rounded-full bg-black/40 px-4 py-2 text-sm font-semibold">
			Edit
		</button>
	</div>

	<main class="relative -mt-16 px-5 pb-28">
		<p class="text-sm font-semibold text-primary">{formatConcertDate(concert.date)}</p>
		<h1 class="mt-1 font-display text-5xl">{concert.artist}</h1>
		<p class="mt-2 flex items-center gap-1 text-muted-foreground">
			<MapPin class="size-4 shrink-0" />
			{concert.venue} · {concert.city}
		</p>

		{#if concert.timesSeen > 1}
			<span class="mt-4 inline-block rounded-full bg-card px-3 py-1 text-sm">
				{timesSeenText(concert.timesSeen)}
			</span>
		{/if}
	</main>
</div>
