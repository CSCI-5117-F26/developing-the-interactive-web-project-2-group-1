<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ChevronDown, ChevronLeft, ChevronUp, ExternalLink, MapPin, Plus } from '@lucide/svelte';
	import { formatConcertDate } from '#lib/dates.ts';
	import { uploadPhoto } from '#lib/upload.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import placeholderTicket from '#lib/assets/placeholder-ticket.jpg';
	import { deleteConcert, getListenLink } from '#lib/concerts.ts';

	let { data } = $props();
	let concert = $derived(data.concert);

	// number songs across all sets so the encore keeps counting up
	let numberedSets = $derived.by(() => {
		let n = 0;
		return concert.sets.map((set) => ({
			label: setLabel(set),
			songs: set.songs.map((song) => ({ number: ++n, name: song.name }))
		}));
	});
	let songCount = $derived(concert.sets.reduce((total, set) => total + set.songs.length, 0));

	// setlist.fm leaves most set names blank, encores just have a number
	function setLabel(set: { name: string; encore: number }) {
		if (set.name) return set.name.toUpperCase();
		if (set.encore > 1) return 'ENCORE ' + set.encore;
		if (set.encore === 1) return 'ENCORE';
		return '';
	}
	let copied = $state(false);
	let showAllSongs = $state(false);

	let fileInput = $state<HTMLInputElement>();
	let deleting = $state(false);
	let deleteError = $state('');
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
	let listening = $state(false);
	let listenError = $state('');

	async function listen() {
		// open the new tab right away. Phones block tabs opened after waiting on the server
		const tab = window.open('', '_blank');
		listening = true;
		listenError = '';
		try {
			const url = (await getListenLink(concert.id)) ?? 'https://www.tunemymusic.com/';
			if (tab) tab.location.href = url;
			else window.location.href = url;
		} catch (e) {
			tab?.close();
			listenError = e instanceof Error ? e.message : 'Something went wrong';
		} finally {
			listening = false;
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

	async function handleDelete() {
		if (!confirm("Are you sure you want to delete the concert and all related media?")) return;

		deleting = true;
		deleteError = '';
		try {
			await deleteConcert(concert.id);
			await goto(resolve('/concerts'));
		} catch (e) {
			deleteError = e instanceof Error ? e.message : 'Delete failed';
			deleting = false;
		}
	}
</script>

<div>
	<div class={['relative h-72', concert.photoUrls.length > 0 && 'md:h-96']}>
		{#if concert.photoUrls.length > 0}
			<img src={concert.photoUrls[0]} alt="" class="absolute inset-0 h-full w-full object-cover" />
			<div
				class="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-background"
			></div>
		{:else}
			<div class="absolute inset-0 bg-linear-to-b from-primary/30 to-background"></div>
		{/if}

		<!-- the photo fills the whole screen, but the buttons stay lined up with the text below -->
		<div class="relative mx-auto flex max-w-md items-center justify-between p-4">
			<a
				href={resolve('/concerts')}
				aria-label="Back to concerts"
				class="flex size-10 items-center justify-center rounded-full bg-black/40"
			>
				<ChevronLeft class="size-6" />
			</a>
			<button class="rounded-full bg-black/40 px-4 py-2 text-sm font-semibold">Edit</button>
		</div>
	</div>

	<main class="relative mx-auto -mt-16 max-w-md px-5 pb-28">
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
			<Button onclick={listen} disabled={listening || songCount === 0} size="lg" class="h-11 flex-1">
				{listening ? 'Loading…' : 'Listen'}
			</Button>
			<Button onclick={share} variant="outline" size="lg" class="h-11 flex-1">
				{copied ? 'Copied!' : 'Share'}
			</Button>
		</div>
		{#if listenError}
				<p class="mt-2 text-sm text-destructive">{listenError}</p>
		{/if}

		<section class="mt-8">
			<div class="mb-3 flex items-baseline justify-between">
				<h2 class="text-2xl font-bold">Setlist</h2>
				{#if songCount > 0}
					<span class="text-muted-foreground">{songCount} songs</span>
				{/if}
			</div>

			{#each numberedSets as set, i (i)}
				<!-- only the first 5 songs show until you expand, so later set headings wait too -->
				{#if set.label && (showAllSongs || (set.songs[0]?.number ?? 0) <= 5)}
					<p class="mt-4 text-xs font-semibold tracking-wide text-muted-foreground">{set.label}</p>
				{/if}
				<ol>
					{#each set.songs as song (song.number)}
						{#if showAllSongs || song.number <= 5}
							<li class="flex gap-4 border-b border-border py-3">
								<span class="w-6 text-right text-muted-foreground">{song.number}</span>
								<span>{song.name}</span>
							</li>
						{/if}
					{/each}
				</ol>
			{:else}
				<p class="text-muted-foreground">No setlist saved for this show.</p>
			{/each}

			{#if songCount > 5}
				<button
					onclick={() => (showAllSongs = !showAllSongs)}
					class="mt-4 flex items-center gap-1 font-semibold text-primary"
				>
					{#if showAllSongs}
						Show less
						<ChevronUp class="size-4" />
					{:else}
						Show all {songCount} songs
						<ChevronDown class="size-4" />
					{/if}
				</button>
			{/if}
			<a
				href={concert.setlistUrl ?? 'https://www.setlist.fm'}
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

		<section class="mt-8">
					<Button
					onclick={handleDelete}
					disabled={deleting}
					aria-label="Delete Concert"
					size="lg"
					class="h-11 flex-1 w-full"
				>
				{ deleting ? 'Deleting...' : 'Delete Concert'}
				</Button>	
		</section>

	</main>
</div>
