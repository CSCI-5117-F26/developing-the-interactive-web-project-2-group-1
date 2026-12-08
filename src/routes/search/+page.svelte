<script lang="ts">
	// find a show by typing it in, for when you don't have a ticket to scan.
	// same form and same pick-a-show screen as the scan page, just no photo
	import { resolve } from '$app/paths';
	import AppHeader from '#lib/components/app-header.svelte';
	import ShowDetailsForm, { type ShowDetails } from '#lib/components/scan/show-details-form.svelte';
	import ConfirmShow, { type ShowChoice } from '#lib/components/scan/confirm-show.svelte';

	let step = $state<'form' | 'pick'>('form');
	let details = $state<ShowDetails>({ artist: '', date: '', venue: '', city: '' });

	function search(confirmed: ShowDetails) {
		details = confirmed;
		step = 'pick';
	}

	function save(choice: ShowChoice) {
		// saving comes next, this just has what to save for now
		console.log('would save', choice);
	}
</script>

<main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-2 pb-6">
	{#if step === 'form'}
		<AppHeader title="Find a show" backHref={resolve('/concerts')} />
		<p class="mt-2 text-sm text-muted-foreground">
			Only the artist is needed. Adding the date or city helps us find the right show.
		</p>
		<div class="mt-6">
			<ShowDetailsForm bind:details submitLabel="Search" onsubmit={search} />
		</div>
	{:else}
		<AppHeader title="Find a show" onback={() => (step = 'form')} />
		<ConfirmShow {details} onchoose={save} onedit={() => (step = 'form')} />
	{/if}
</main>
