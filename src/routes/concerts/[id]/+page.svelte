<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ChevronDown, ChevronLeft, ChevronUp, ExternalLink, MapPin, Plus } from '@lucide/svelte';
	import { formatConcertDate } from '#lib/dates.ts';
	import { uploadPhoto } from '#lib/upload.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import placeholderTicket from '#lib/assets/placeholder-ticket.jpg';

	const placeholderSongCount = 21;
	const placeholderMainSet = [
		{ number: 1, name: 'Summer' },
		{ number: 2, name: 'Feel So Close' },
		{ number: 3, name: 'Blame' },
		{ number: 4, name: 'How Deep Is Your Love' },
		{ number: 5, name: 'Slide' },
		{ number: 6, name: 'This Is What You Came For' },
		{ number: 7, name: 'Outside' },
		{ number: 8, name: 'Sweet Nothing' },
		{ number: 9, name: 'I Need Your Love' },
		{ number: 10, name: 'Under Control' },
		{ number: 11, name: 'Promises' },
		{ number: 12, name: 'Giant' },
		{ number: 13, name: 'Miracle' },
		{ number: 14, name: 'Thinking About You' },
		{ number: 15, name: 'Feels' },
		{ number: 16, name: 'Rollin' },
		{ number: 17, name: 'Desire' },
		{ number: 18, name: 'Potion' },
		{ number: 19, name: 'Bounce' }
	];
	const placeholderEncore = [
		{ number: 20, name: 'We Found Love' },
		{ number: 21, name: 'One Kiss' }
	];

	let { data } = $props();
	let concert = $derived(data.concert);
	let copied = $state(false);
	let showAllSongs = $state(false);

	let fileInput = $state<HTMLInputElement>();
	let uploading = $state(false);
	let uploadError = $state('');

	function pickPhotos() {
		fileInput?.click();
	}

	async function onPhotosPicked() {
		if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
			return;
		}

		uploading = true;
		uploadError = '';
		for (const file of fileInput.files) {
			try {
				await uploadPhoto(file, concert.id);
			} catch (e) {
				uploadError = e instanceof Error ? e.message : 'Upload failed';
				break;
			}
		}
		uploading = false;
		fileInput.value = '';
		await invalidateAll();
	}

	async function share() {
		const text =
			concert.artist +
			' at ' +
			concert.venue +
			', ' +
			concert.city +
			' (' +
			formatConcertDate(concert.date) +
			')';

		if (navigator.share) {
			try {
				await navigator.share({ text: text });
			} catch {
				return;
			}
		} else {
			await navigator.clipboard.writeText(text);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		}
	}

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

		<div class="mt-6 flex gap-3">
			<Button
				href="https://www.tunemymusic.com/"
				target="_blank"
				rel="noreferrer"
				size="lg"
				class="h-11 flex-1"
			>
				Listen
			</Button>
			<Button onclick={share} variant="outline" size="lg" class="h-11 flex-1">
				{copied ? 'Copied!' : 'Share'}
			</Button>
		</div>

		<section class="mt-8">
			<div class="mb-3 flex items-baseline justify-between">
				<h2 class="text-2xl font-bold">Setlist</h2>
				<span class="text-muted-foreground">{placeholderSongCount} songs</span>
			</div>

			<ol>
				{#each placeholderMainSet as song (song.number)}
					{#if showAllSongs || song.number <= 5}
						<li class="flex gap-4 border-b border-border py-3">
							<span class="w-6 text-right text-muted-foreground">{song.number}</span>
							<span>{song.name}</span>
						</li>
					{/if}
				{/each}
			</ol>

			{#if showAllSongs}
				<p class="mt-4 text-xs font-semibold tracking-wide text-muted-foreground">ENCORE</p>
				<ol>
					{#each placeholderEncore as song (song.number)}
						<li class="flex gap-4 border-b border-border py-3">
							<span class="w-6 text-right text-muted-foreground">{song.number}</span>
							<span>{song.name}</span>
						</li>
					{/each}
				</ol>
			{/if}

			<button
				onclick={() => (showAllSongs = !showAllSongs)}
				class="mt-4 flex items-center gap-1 font-semibold text-primary"
			>
				{#if showAllSongs}
					Show less
					<ChevronUp class="size-4" />
				{:else}
					Show all {placeholderSongCount} songs
					<ChevronDown class="size-4" />
				{/if}
			</button>
			<a
				href="https://www.setlist.fm"
				target="_blank"
				rel="noreferrer"
				class="mt-2 flex items-center gap-1 text-sm text-muted-foreground"
			>
				Setlist from setlist.fm
				<ExternalLink class="size-3.5" />
			</a>
		</section>

		<section class="mt-8">
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-2xl font-bold">Photos</h2>
				<button onclick={pickPhotos} disabled={uploading} class="font-semibold text-primary">
					{uploading ? 'Uploading…' : 'Add'}
				</button>
			</div>

			{#if uploadError}
				<p class="mb-3 text-sm text-destructive">{uploadError}</p>
			{/if}

			<div class="grid grid-cols-3 gap-2">
				{#each concert.photoUrls as url (url)}
					<img src={url} alt="" class="aspect-square w-full rounded-xl object-cover" />
				{/each}
				<button
					onclick={pickPhotos}
					disabled={uploading}
					aria-label="Add photos"
					class="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-border text-muted-foreground"
				>
					<Plus class="size-6" />
				</button>
			</div>

			<input
				bind:this={fileInput}
				onchange={onPhotosPicked}
				type="file"
				accept="image/*"
				multiple
				class="hidden"
			/>
		</section>

		<section class="mt-8">
			<h2 class="mb-3 text-2xl font-bold">Your ticket</h2>
			{#if concert.ticketUrl}
				<img src={concert.ticketUrl} alt="Your ticket" class="w-full rounded-xl" />
			{:else}
				<img src={placeholderTicket} alt="Example ticket" class="w-full rounded-xl" />
			{/if}
		</section>
	</main>
</div>
