<script lang="ts">
	// find a show by typing it in, for when you don't have a ticket to scan.
	// same form and same pick-a-show screen as the scan page, just no photo
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { saveConcert } from '#lib/save-concert.ts';
	import AppHeader from '#lib/components/app-header.svelte';
	import ShowDetailsForm, { type ShowDetails } from '#lib/components/scan/show-details-form.svelte';
	import ConfirmShow, { type ShowChoice } from '#lib/components/scan/confirm-show.svelte';

	let step = $state<'form' | 'pick'>('form');
	let details = $state<ShowDetails>({ artist: '', date: '', venue: '', city: '' });

	function search(confirmed: ShowDetails) {
		details = confirmed;
		step = 'pick';
	}

	// if this throws, the pick-show screen shows the error
	async function save(choice: ShowChoice) {
		await saveConcert(choice);
		// TODO: go to the new concert's page once that's built, the list for now
		await goto(resolve('/concerts'));
	}
</script>

<svelte:head>
	<title>Search for a concert | Stubd</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-2 pb-6">
	{#if step === 'form'}
		<AppHeader title="Find a concert" backHref={resolve('/concerts')} />
		<p class="mt-2 text-sm text-muted-foreground">
			Only the artist is needed. Adding the date or city helps us find the right concert.
		</p>
		<div class="mt-6">
			<ShowDetailsForm bind:details submitLabel="Search" onsubmit={search} />
		</div>
	{:else}
		<AppHeader title="Find a concert" onback={() => (step = 'form')} />
		<ConfirmShow {details} onchoose={save} onedit={() => (step = 'form')} />
	{/if}
</main>
