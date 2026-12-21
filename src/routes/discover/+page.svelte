<script lang="ts">
	import {
		CalendarXIcon,
		CaretDownIcon,
		CircleNotchIcon,
		MapPinIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import LocationDrawer from '#lib/components/LocationDrawer.svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import ProfileMenu from '#lib/components/ProfileMenu.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let { data } = $props();
	function reasonFor(event) {
		if (event.seenArtist) return `You've seen ${event.seenArtist}`;
		if (event.knownVenue) return `You've been to ${event.knownVenue}`;
		return null; //default if no history
	}
	let locationDrawerOpen = $state(false);
	let cityName = $derived(data.city.split(',')[0]);

	const FILTERS = [
		{ value: 'all', label: 'All upcoming' },
		{ value: 'today', label: 'Today' },
		{ value: 'tomorrow', label: 'Tomorrow' },
		{ value: 'weekend', label: 'This weekend' },
		{ value: 'week', label: 'Next 7 days' },
		{ value: 'month', label: 'This month' }
	];

	let filter = $state('all');

	// the date some days from now, like 2026-12-22
	function day(days = 0) {
		const now = new Date();
		const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
		const month = String(d.getMonth() + 1).padStart(2, '0');
		return `${d.getFullYear()}-${month}-${String(d.getDate()).padStart(2, '0')}`;
	}

	function matchesFilter(date: string | null) {
		if (!date) return filter === 'all';
		if (date < day()) return false; // saved results can have shows that already happened

		const weekday = new Date().getDay();
		const toSunday = weekday === 0 ? 0 : 7 - weekday;

		if (filter === 'today') return date === day();
		if (filter === 'tomorrow') return date === day(1);
		if (filter === 'weekend') return date >= day(toSunday - 2) && date <= day(toSunday);
		if (filter === 'week') return date <= day(6);
		if (filter === 'month') return date.slice(0, 7) === day().slice(0, 7);
		return true;
	}
</script>

<svelte:head>
	<title>Discover | Stubd</title>
</svelte:head>

<div
	class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-primary/30 to-transparent"
></div>

<main class="relative mx-auto max-w-md px-5 pt-12 pb-28 md:max-w-4xl md:pt-24">
	<header class="mb-8 md:absolute md:top-23 md:right-5 md:mb-0">
		<div class="mb-3 flex items-center justify-between md:hidden">
			<h1 class="font-display text-5xl">Discover</h1>
			<ProfileMenu />
		</div>
		<button
			onclick={() => (locationDrawerOpen = true)}
			aria-label="Change location"
			class="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm"
		>
			<MapPinIcon class="size-4 text-primary" />
			{cityName}
			<CaretDownIcon class="size-4 text-muted-foreground" />
		</button>
	</header>

	{#await data.concerts}
		<div class="mt-32 flex justify-center">
			<CircleNotchIcon class="size-10 animate-spin text-primary" />
		</div>
	{:then concerts}
		{#if !concerts}
			<div class="mt-24 flex flex-col items-center gap-4 text-center">
				<div
					class="flex size-24 items-center justify-center rounded-full bg-card text-muted-foreground"
				>
					<WarningCircleIcon class="size-10" />
				</div>
				<p class="text-muted-foreground">Couldn't load concerts</p>
			</div>
		{:else if concerts.length === 0}
			<div class="mt-24 flex flex-col items-center gap-4 text-center">
				<div
					class="flex size-24 items-center justify-center rounded-full bg-card text-muted-foreground"
				>
					<CalendarXIcon class="size-10" />
				</div>
				<p class="text-muted-foreground">No concerts found in {cityName}</p>
			</div>
		{:else}
			{#await data.recommendations then recommendations}
				{#if recommendations.length > 0}
					<section class="mb-8">
						<h2 class="mb-3 text-xl font-bold">Recommended for you</h2>
						<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
							{#each recommendations as event, i (i)}
								<EventRow {event} reason={reasonFor(event)} />
							{/each}
						</div>
					</section>
				{/if}
			{/await}
			{@const shown = concerts.filter((c) => matchesFilter(c.isoDate))}
			<section>
				<h2 class="mb-3 text-xl font-bold">Coming to {cityName}</h2>
				<div class="-mx-5 mb-4 flex scrollbar-none gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
					{#each FILTERS as f (f.value)}
						<Button
							size="sm"
							variant={filter === f.value ? 'default' : 'outline'}
							aria-pressed={filter === f.value}
							class="rounded-full px-3.5"
							onclick={() => (filter = f.value)}
						>
							{f.label}
						</Button>
					{/each}
				</div>
				<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
					{#each shown as event, i (i)}
						<EventRow
							{event}
							reason={event.knownVenue ? `You've been to ${event.knownVenue}` : null}
						/>
					{:else}
						<p class="text-muted-foreground">Nothing for these dates</p>
					{/each}
				</div>
			</section>
		{/if}
	{/await}
</main>

<LocationDrawer bind:open={locationDrawerOpen} city={data.city} />
<NavBar />
