<script lang="ts" module>
	// what we search setlist.fm with. everything's a string so it can bind to inputs,
	// empty string means they left it blank
	export type ShowDetails = { artist: string; date: string; venue: string; city: string };

	// a note to show under a field, e.g. when the scan couldn't read it
	export type FieldHints = Partial<Record<keyof ShowDetails, string>>;
</script>

<script lang="ts">
	// the "does this look right?" form after a scan, and the manual search form.
	// only artist is required, the rest just narrows down the results
	import type { Snippet } from 'svelte';
	import {
		Field,
		FieldDescription,
		FieldGroup,
		FieldLabel
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let {
		details = $bindable({ artist: '', date: '', venue: '', city: '' }),
		hints = {},
		submitLabel,
		onsubmit,
		extra
	}: {
		details?: ShowDetails;
		hints?: FieldHints; // fields to highlight so people check them
		submitLabel: string;
		onsubmit: (details: ShowDetails) => void;
		extra?: Snippet; // more buttons under the main one, like "Retake photo"
	} = $props();

	const id = $props.id();

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const clean = {
			artist: details.artist.trim(),
			date: details.date,
			venue: details.venue.trim(),
			city: details.city.trim()
		};
		if (!clean.artist) return;
		onsubmit(clean);
	}
</script>

{#snippet hint(field: keyof ShowDetails)}
	{#if hints[field]}
		<FieldDescription class="text-amber-400">{hints[field]}</FieldDescription>
	{/if}
{/snippet}

<form onsubmit={submit}>
	<FieldGroup>
		<Field>
			<FieldLabel for="artist-{id}">Artist</FieldLabel>
			<Input
				id="artist-{id}"
				bind:value={details.artist}
				placeholder="Who did you see?"
				autocomplete="off"
				required
				class={hints.artist ? 'border-amber-400' : ''}
			/>
			{@render hint('artist')}
		</Field>
		<Field>
			<FieldLabel for="date-{id}">
				Date <span class="text-muted-foreground">(optional)</span>
			</FieldLabel>
			<!-- scheme-dark so the little calendar icon shows up on our dark background -->
			<Input
				id="date-{id}"
				type="date"
				bind:value={details.date}
				class="scheme-dark {hints.date ? 'border-amber-400' : ''}"
			/>
			{@render hint('date')}
		</Field>
		<Field>
			<FieldLabel for="venue-{id}">
				Venue <span class="text-muted-foreground">(optional)</span>
			</FieldLabel>
			<Input
				id="venue-{id}"
				bind:value={details.venue}
				placeholder="e.g. Madison Square Garden"
				autocomplete="off"
				class={hints.venue ? 'border-amber-400' : ''}
			/>
			{@render hint('venue')}
		</Field>
		<Field>
			<FieldLabel for="city-{id}">
				City <span class="text-muted-foreground">(optional)</span>
			</FieldLabel>
			<Input
				id="city-{id}"
				bind:value={details.city}
				placeholder="e.g. Minneapolis"
				autocomplete="off"
				class={hints.city ? 'border-amber-400' : ''}
			/>
			{@render hint('city')}
		</Field>

		<div class="flex flex-col gap-3 pt-2">
			<Button type="submit" size="lg" class="w-full rounded-full" disabled={!details.artist.trim()}>
				{submitLabel}
			</Button>
			{@render extra?.()}
		</div>
	</FieldGroup>
</form>
