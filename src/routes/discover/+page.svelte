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

	let { data } = $props();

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

	function day(days = 0) {
		const d = new Date();
		d.setDate(d.getDate() + days);
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const dd = String(d.getDate()).padStart(2, '0');
		return `${d.getFullYear()}-${m}-${dd}`;
	}
	function range(filter) {
		const d = new Date().getDay();
		const toSunday = d === 0 ? 0 : 7 - d;
		const daysLeft =
			new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() -
			new Date().getDate();
		if (filter === 'today') return [day(0), day(0)];
		if (filter === 'tomorrow') return [day(1), day(1)];
		if (filter === 'weekend') return [day(Math.max(0, toSunday - 2)), day(toSunday)];
		if (filter === 'week') return [day(0), day(6)];
		if (filter === 'month') return [day(0), day(daysLeft)];

		return null;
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
								<EventRow {event} />
							{/each}
						</div>
					</section>
				{/if}
			{/await}
			<section>
				<h2 class="mb-3 text-xl font-bold">Coming to {cityName}</h2>
				<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
					{#each concerts as event, i (i)}
						<EventRow {event} />
					{/each}
				</div>
			</section>
		{/if}
	{/await}
</main>

<LocationDrawer bind:open={locationDrawerOpen} city={data.city} />
<NavBar />
