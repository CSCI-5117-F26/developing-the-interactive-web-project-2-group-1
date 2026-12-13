<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Plus, Ticket, User } from '@lucide/svelte';
	import { authClient } from '#lib/auth-client.ts';
	import AddConcertDrawer from '#lib/components/AddConcertDrawer.svelte';
	import ConcertCard from '#lib/components/ConcertCard.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { ConcertSummary } from '#lib/types.ts';

	let { data } = $props();

	type YearGroup = { year: string; concerts: ConcertSummary[] };

	function groupByYear(concerts: ConcertSummary[]) {
		const groups: YearGroup[] = [];
		for (const concert of concerts) {
			const year = concert.date.slice(0, 4);
			const lastGroup = groups[groups.length - 1];
			if (lastGroup && lastGroup.year === year) {
				lastGroup.concerts.push(concert);
			} else {
				groups.push({ year: year, concerts: [concert] });
			}
		}
		return groups;
	}

	let groups = $derived(groupByYear(data.concerts));
	let addDrawerOpen = $state(false);

	async function logOut() {
		await authClient.signOut();
		goto(resolve('/'));
	}
</script>

<div
	class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-primary/30 to-transparent"
></div>

<main class="relative mx-auto max-w-md px-5 pt-12 pb-28">
	<header class="mb-6 flex items-center justify-between">
		<h1 class="font-display text-5xl">Concerts</h1>
		<a href={resolve('/discover')} title="Discover concerts"> Discover Page</a>
		<button
			onclick={logOut}
			aria-label="Log out"
			title="Log out"
			class="flex size-11 items-center justify-center rounded-full bg-card text-muted-foreground"
		>
			<User class="size-5" />
		</button>
	</header>

	{#if data.concerts.length === 0}
		<div class="mt-24 flex flex-col items-center text-center">
			<div
				class="mb-6 flex size-24 items-center justify-center rounded-full bg-card text-muted-foreground"
			>
				<Ticket class="size-10" />
			</div>
			<h2 class="text-2xl font-bold">No concerts yet</h2>
			<p class="mt-2 max-w-xs text-muted-foreground">
				Scan a ticket or search for a show to start your concert journal.
			</p>
			<Button onclick={() => (addDrawerOpen = true)} size="lg" class="mt-6 rounded-full px-6">
				Add your first concert
			</Button>
		</div>
	{/if}

	{#each groups as group (group.year)}
		<section class="mb-6">
			<div class="mb-3 flex items-center gap-3">
				<h2 class="text-2xl font-bold">{group.year}</h2>
				<div class="h-px flex-1 bg-border"></div>
				<span class="text-muted-foreground">
					{group.concerts.length}
					{group.concerts.length === 1 ? 'concert' : 'concerts'}
				</span>
			</div>
			<div class="flex flex-col gap-3">
				{#each group.concerts as concert (concert.id)}
					<ConcertCard {concert} />
				{/each}
			</div>
		</section>
	{/each}
</main>

<button
	onclick={() => (addDrawerOpen = true)}
	aria-label="Add a concert"
	class="fixed bottom-6 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"
>
	<Plus class="size-7" />
</button>

<AddConcertDrawer bind:open={addDrawerOpen} />
