<script lang="ts" module>
	import type { FindResult } from '#lib/server/setlistfm.js';

	// one show from setlist.fm, without the songs (we grab those when saving)
	export type ShowOption = FindResult['alternatives'][number];

	// what the page gets back: the show they picked (or null for "save it anyway"),
	// plus the details to save with it
	export type ShowChoice = { show: ShowOption | null; details: ShowDetails };
</script>

<script lang="ts">
	// "is this your show?" screen. looks up the details on setlist.fm and lets them
	// pick the right show, or save it without one if it's not on there
	import { CheckIcon, CircleNotchIcon } from 'phosphor-svelte';
	import { formatConcertDate } from '#lib/dates.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Field, FieldGroup, FieldLabel } from '#lib/components/ui/field/index.js';
	import type { ShowDetails } from './show-details-form.svelte';

	let {
		details,
		onchoose,
		onedit
	}: {
		details: ShowDetails;
		onchoose: (choice: ShowChoice) => Promise<void>; // saves it, throws if that fails
		onedit: () => void; // back to the form
	} = $props();

	let loading = $state(true);
	let errorMsg = $state('');
	let saving = $state(false);
	let saveError = $state('');
	let result = $state<FindResult | null>(null);
	let selectedId = $state<string | null>(null);

	// "save it anyway" needs a full date, venue and city, so ask for whatever's missing
	let askingForMissing = $state(false);
	let extra = $state<ShowDetails>({ artist: '', date: '', venue: '', city: '' });

	// best match first, then the rest
	let options = $derived<ShowOption[]>(
		result?.match ? [result.match, ...result.alternatives] : (result?.alternatives ?? [])
	);

	let controller: AbortController | null = null;

	// look it up when this shows up. the effect cleanup cancels it if they leave mid-search
	$effect(() => {
		start(details);
		return () => controller?.abort();
	});

	function start(d: ShowDetails) {
		controller?.abort();
		controller = new AbortController();
		lookUp(d, controller.signal);
	}

	async function lookUp(d: ShowDetails, signal: AbortSignal) {
		loading = true;
		errorMsg = '';
		result = null;
		selectedId = null;
		askingForMissing = false;

		// built by hand because the lint rule doesn't like URLSearchParams in components
		const query = Object.entries(d)
			.filter(([, v]) => v)
			.map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
			.join('&');

		try {
			const res = await fetch(`/api/setlist?${query}`, { signal });
			if (!res.ok) {
				const { message } = await res.json().catch(() => ({ message: '' }));
				throw new Error(message || "Couldn't reach setlist.fm, try again");
			}
			const r: FindResult = await res.json();
			result = r;
			// only pick one for them if we're confident it's the right show
			if (r.status === 'matched' && r.match) selectedId = r.match.setlist_id;
		} catch (err) {
			if (signal.aborted) return;
			errorMsg = err instanceof Error ? err.message : "Couldn't reach setlist.fm, try again";
		} finally {
			if (!signal.aborted) loading = false;
		}
	}

	// how far the show is from the date on the ticket, e.g. "Day before your ticket"
	function dateNote(showDate: string): string | null {
		if (!details.date) return null;
		const days = Math.round(
			(Date.parse(showDate) - Date.parse(details.date)) / (24 * 60 * 60 * 1000)
		);
		if (days === 0) return 'Same day as your ticket';
		if (Math.abs(days) > 30) return null; // too far off to be worth pointing out
		const when = days < 0 ? 'before' : 'after';
		return Math.abs(days) === 1
			? `Day ${when} your ticket`
			: `${Math.abs(days)} days ${when} your ticket`;
	}

	// hand it to the page to save, and show "Saving…" / the error while that happens
	async function choose(choice: ShowChoice) {
		if (saving) return;
		saving = true;
		saveError = '';
		try {
			await onchoose(choice);
		} catch (err) {
			saveError = err instanceof Error ? err.message : "Couldn't save that, try again";
		} finally {
			saving = false;
		}
	}

	function addPicked() {
		const show = options.find((o) => o.setlist_id === selectedId);
		if (show) choose({ show, details });
	}

	function saveAnyway() {
		extra = { ...details };
		saveError = '';
		// all there already? then just save
		if (details.date && details.venue && details.city) {
			choose({ show: null, details });
		} else {
			askingForMissing = true;
		}
	}

	function saveWithMissing(e: SubmitEvent) {
		e.preventDefault();
		const filled = {
			...extra,
			venue: extra.venue.trim(),
			city: extra.city.trim()
		};
		if (!filled.date || !filled.venue || !filled.city) return;
		choose({ show: null, details: filled });
	}
</script>

{#snippet saveProblem()}
	{#if saveError}
		<p class="text-center text-sm text-destructive">{saveError}</p>
	{/if}
{/snippet}

{#if loading}
	<div class="flex flex-1 flex-col items-center justify-center gap-3 py-24">
		<CircleNotchIcon class="size-10 animate-spin text-primary" />
		<p class="font-medium">Checking setlist.fm…</p>
	</div>
{:else if errorMsg}
	<div class="flex flex-col items-center gap-2 py-16 text-center">
		<p class="font-semibold">Couldn't check setlist.fm</p>
		<p class="text-sm text-muted-foreground">{errorMsg}</p>
	</div>
	<div class="mt-auto flex flex-col gap-3">
		{@render saveProblem()}
		<Button size="lg" class="w-full rounded-full" disabled={saving} onclick={() => start(details)}>
			Try again
		</Button>
		<Button
			variant="outline"
			size="lg"
			class="w-full rounded-full"
			disabled={saving}
			onclick={saveAnyway}
		>
			{saving ? 'Saving…' : 'Save it anyway'}
		</Button>
	</div>
{:else if askingForMissing}
	<!-- saving without a setlist.fm show, so we need these from them instead -->
	<div class="mt-4">
		<h2 class="font-display text-3xl">A few more details</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			We need these to save it. A best guess is fine, you can change it later.
		</p>
	</div>
	<form onsubmit={saveWithMissing} class="mt-6">
		<FieldGroup>
			{#if !details.date}
				<Field>
					<FieldLabel for="missing-date">When was the concert?</FieldLabel>
					<Input
						id="missing-date"
						type="date"
						bind:value={extra.date}
						required
						class="scheme-dark"
					/>
				</Field>
			{/if}
			{#if !details.venue}
				<Field>
					<FieldLabel for="missing-venue">What venue?</FieldLabel>
					<Input id="missing-venue" bind:value={extra.venue} required autocomplete="off" />
				</Field>
			{/if}
			{#if !details.city}
				<Field>
					<FieldLabel for="missing-city">What city?</FieldLabel>
					<Input id="missing-city" bind:value={extra.city} required autocomplete="off" />
				</Field>
			{/if}
			<div class="flex flex-col gap-3 pt-2">
				{@render saveProblem()}
				<Button type="submit" size="lg" class="w-full rounded-full" disabled={saving}>
					{saving ? 'Saving…' : 'Save concert'}
				</Button>
				<Button
					variant="outline"
					size="lg"
					class="w-full rounded-full"
					disabled={saving}
					onclick={() => (askingForMissing = false)}
				>
					Back
				</Button>
			</div>
		</FieldGroup>
	</form>
{:else if options.length === 0}
	<!-- nothing on setlist.fm. happens a lot for small shows, classical, or shows that haven't happened yet -->
	<div class="flex flex-col items-center gap-2 py-16 text-center">
		{#if result?.status === 'upcoming'}
			<p class="font-semibold">This concert hasn't happened yet</p>
			<p class="text-sm text-muted-foreground">
				setlist.fm only has concerts once they've happened. You can still save it now.
			</p>
		{:else}
			<p class="font-semibold">Couldn't find this concert on setlist.fm</p>
			<p class="text-sm text-muted-foreground">
				Check the spelling, or try with fewer details. You can also save it without a setlist.
			</p>
		{/if}
	</div>
	<div class="mt-auto flex flex-col gap-3">
		{@render saveProblem()}
		<Button size="lg" class="w-full rounded-full" disabled={saving} onclick={saveAnyway}>
			{saving ? 'Saving…' : 'Save it anyway'}
		</Button>
		<Button
			variant="outline"
			size="lg"
			class="w-full rounded-full"
			disabled={saving}
			onclick={onedit}
		>
			Edit details
		</Button>
	</div>
{:else}
	<div class="mt-4">
		<h2 class="font-display text-3xl">Is this your concert?</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			Found {options.length}
			{options.length === 1 ? 'possible match' : 'possible matches'} on setlist.fm
		</p>
	</div>

	<ul class="mt-6 flex flex-col gap-3">
		{#each options as show (show.setlist_id)}
			{@const selected = show.setlist_id === selectedId}
			{@const note = dateNote(show.date)}
			<li>
				<button
					onclick={() => (selectedId = show.setlist_id)}
					aria-pressed={selected}
					class="flex w-full items-start gap-3 rounded-2xl border-2 bg-card p-4 text-left transition {selected
						? 'border-primary'
						: 'border-transparent'}"
				>
					<div class="min-w-0 flex-1">
						<p class="text-sm font-medium text-primary">{formatConcertDate(show.date)}</p>
						<p class="mt-1 truncate text-lg font-semibold">{show.artist}</p>
						<p class="truncate text-sm text-muted-foreground">
							{[show.venue, show.city].filter(Boolean).join(' · ')}
						</p>
						<div class="mt-2 flex flex-wrap gap-2 text-xs">
							<span class="rounded-full bg-muted px-2.5 py-1">
								{show.has_setlist ? `${show.song_count} songs` : 'No songs yet'}
							</span>
							{#if note}
								<span class="rounded-full bg-muted px-2.5 py-1">{note}</span>
							{/if}
						</div>
					</div>
					<!-- check mark circle, filled in when this one's picked -->
					<span
						class="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 {selected
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-muted-foreground/40'}"
					>
						{#if selected}<CheckIcon class="size-4" />{/if}
					</span>
				</button>
			</li>
		{/each}
	</ul>

	<div class="mt-6 flex flex-col gap-3">
		{@render saveProblem()}
		<Button
			size="lg"
			class="w-full rounded-full"
			disabled={!selectedId || saving}
			onclick={addPicked}
		>
			{saving ? 'Saving…' : 'Yes, add this concert'}
		</Button>
		<Button
			variant="outline"
			size="lg"
			class="w-full rounded-full"
			disabled={saving}
			onclick={saveAnyway}
		>
			None of these, save it anyway
		</Button>
	</div>
{/if}
