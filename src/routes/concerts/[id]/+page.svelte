<script lang="ts">
	import { goto, invalidateAll, snapshot } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		ArrowDownIcon,
		ArrowSquareOutIcon,
		ArrowUpIcon,
		CaretDownIcon,
		CaretLeftIcon,
		CaretUpIcon,
		CheckIcon,
		DotsThreeIcon,
		MapPinIcon,
		PlusIcon,
		TrashIcon,
		XIcon
	} from 'phosphor-svelte';
	import { formatConcertDate } from '#lib/dates.ts';
	import { MAX_PHOTOS, writePicks } from '#lib/story/picks.ts';
	import { uploadPhoto } from '#lib/upload.ts';
	import NavBar from '#lib/components/NavBar.svelte';
	import PhotoViewer from '#lib/components/PhotoViewer.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		deleteConcert,
		deletePhoto,
		deleteTicket,
		getListenLink,
		updateSetlist,
		type EditableSet
	} from '#lib/concerts.ts';

	let { data } = $props();
	let concert = $derived(data.concert);

	// the big picture at the top. it's the artist if they don't have any photos
	let artistPhoto = $state<string | null>(null);
	let topPhoto = $derived(concert.photoUrls[0] ?? artistPhoto);
	$effect(() => {
		data.artistPhoto?.then((url) => (artistPhoto = url));
	});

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

	// which photos go on the share image, by their spot in the list. the first one is the main photo
	// svelte-ignore state_referenced_locally
	let picked = $state(data.picked);
	// keeps them if you refresh or use the browser's back button
	snapshot({ capture: () => $state.snapshot(picked), restore: (saved) => (picked = saved) });

	function togglePhoto(i: number) {
		if (picked.includes(i)) {
			picked = picked.filter((other) => other !== i);
		} else if (picked.length < MAX_PHOTOS) {
			picked = [...picked, i];
		}
	}

	function shareText(count: number) {
		if (count === 0) return 'Share';
		return 'Share with ' + count + (count === 1 ? ' photo' : ' photos');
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
		if (!confirm('Are you sure you want to delete the concert and all related media?')) return;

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
	let viewerOpen = $state(false);
	let viewerUrl = $state('');
	let viewerKey = $state('');
	let deletingPhoto = $state(false);
	let photoError = $state('');

	function openPhoto(index: number) {
		viewerUrl = concert.photoUrls[index];
		viewerKey = concert.photoKeys[index];
		photoError = '';
		viewerOpen = true;
	}

	function openTicket() {
		viewerUrl = concert.ticketUrl ?? '';
		viewerKey = '';
		photoError = '';
		viewerOpen = true;
	}

	async function handleDeletePhoto() {
		const name = viewerKey ? 'photo' : 'ticket';
		if (!confirm('Are you sure you want to delete this ' + name + '?')) return;

		deletingPhoto = true;
		photoError = '';
		try {
			if (viewerKey) {
				const deleted = concert.photoKeys.indexOf(viewerKey);
				await deletePhoto(concert.id, viewerKey);
				// the photos after it move up a spot, so the picked ones have to move too
				picked = picked.filter((i) => i !== deleted).map((i) => (i > deleted ? i - 1 : i));
			} else {
				await deleteTicket(concert.id);
			}
			viewerOpen = false;
			await invalidateAll();
		} catch (e) {
			photoError = e instanceof Error ? e.message : 'Delete failed';
		} finally {
			deletingPhoto = false;
		}
	}

	// ---- editing the setlist ----
	let editing = $state(false);
	let draft = $state<EditableSet[]>([]); // a copy of the sets we change while editing
	let saving = $state(false);
	let saveError = $state('');

	// total songs in the draft, for the "N songs" header while editing
	let draftCount = $derived(draft.reduce((total, set) => total + set.songs.length, 0));

	function startEditing() {
		// make a full copy so changes don't touch the real setlist until Save
		draft = JSON.parse(JSON.stringify(concert.sets));
		saveError = '';
		editing = true;
	}

	function cancelEditing() {
		editing = false;
		draft = [];
		saveError = '';
		stopAddingSong();
	}

	function removeSong(setIndex: number, songIndex: number) {
		draft[setIndex].songs.splice(songIndex, 1);
	}

	// direction is -1 for up, 1 for down. songs only move within their own set
	function moveSong(setIndex: number, songIndex: number, direction: -1 | 1) {
		const songs = draft[setIndex].songs;
		const target = songIndex + direction;
		if (target < 0 || target >= songs.length) return;
		[songs[songIndex], songs[target]] = [songs[target], songs[songIndex]];
	}

	// the song's number counting across all sets, so encores keep counting up
	function songNumber(setIndex: number, songIndex: number) {
		let n = 0;
		for (let i = 0; i < setIndex; i++) n += draft[i].songs.length;
		return n + songIndex + 1;
	}
	// ---- adding songs ----
	let addingSong = $state(false);
	let newSongName = $state('');

	function startAddingSong() {
		newSongName = '';
		addingSong = true;
	}

	function stopAddingSong() {
		addingSong = false;
		newSongName = '';
	}

	function addSong() {
		const name = newSongName.trim();
		if (!name) return;
		// no sets yet (show had no setlist)? make one to hold the songs
		if (draft.length === 0) draft.push({ name: '', encore: 0, songs: [] });
		// new songs go at the end of the last set, so they get the next number
		draft[draft.length - 1].songs.push({ name: name, coverOf: null, tape: false });
		newSongName = ''; // stay open so you can type the next one
	}

	function onNewSongKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			addSong();
		} else if (e.key === 'Escape') {
			stopAddingSong();
		}
	}

	// puts the cursor in the box as soon as it appears
	function focusOnMount(node: HTMLInputElement) {
		node.focus();
	}

	async function saveEdits() {
		addSong();
		stopAddingSong();
		saving = true;
		saveError = '';
		try {
			await updateSetlist(concert.id, draft);
			await invalidateAll(); // reload the page data so the saved setlist shows
			editing = false;
		} catch (e) {
			saveError = e instanceof Error ? e.message : "Couldn't save your changes";
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>{concert.artist} | Stubd</title>
</svelte:head>

<div>
	<div class={['relative h-72 md:pt-16', topPhoto && 'md:h-96']}>
		{#if topPhoto}
			<!-- faces are usually near the top of artist photos, so don't crop that part off -->
			<img
				src={topPhoto}
				alt=""
				class={[
					'absolute inset-0 h-full w-full object-cover',
					concert.photoUrls.length === 0 && 'object-[50%_20%]'
				]}
			/>
			<div
				class="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-background"
			></div>
		{:else}
			<div class="absolute inset-0 bg-linear-to-b from-primary/30 to-background"></div>
		{/if}

		<!-- the photo fills the whole screen, but the buttons stay lined up with the text below -->
		<div
			class="relative mx-auto flex max-w-md items-center justify-between p-4 md:max-w-4xl md:px-5"
		>
			<a
				href={resolve('/concerts')}
				aria-label="Back to concerts"
				class="flex size-10 items-center justify-center rounded-full bg-black/40 transition-colors hover:bg-black/60 active:bg-black/70"
			>
				<CaretLeftIcon class="size-6" />
			</a>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger
					disabled={deleting}
					aria-label="Concert options"
					class="flex size-10 items-center justify-center rounded-full bg-black/40 transition-colors hover:bg-black/60 active:bg-black/70 disabled:opacity-50"
				>
					<DotsThreeIcon class="size-6" />
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-auto">
					<DropdownMenu.Item variant="destructive" onSelect={handleDelete}>
						<TrashIcon />
						Delete concert
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	</div>

	<main class="relative mx-auto -mt-16 max-w-md px-5 pb-28 md:max-w-4xl">
		<div class="md:grid md:grid-cols-2 md:gap-10">
			<div>
				<p class="text-sm font-semibold text-primary">{formatConcertDate(concert.date)}</p>
				<h1 class="mt-1 font-display text-5xl">{concert.artist}</h1>
				<p class="mt-2 flex items-center gap-1 text-muted-foreground">
					<MapPinIcon class="size-4 shrink-0" />
					{concert.venue} · {concert.city}
				</p>

				{#if concert.timesSeen > 1}
					<span class="mt-4 inline-block rounded-full bg-card px-3 py-1 text-sm">
						{timesSeenText(concert.timesSeen)}
					</span>
				{/if}

				<div class="mt-6 flex gap-3">
					<Button
						onclick={listen}
						disabled={listening || songCount === 0}
						size="lg"
						class="h-11 flex-1"
					>
						{listening ? 'Loading…' : 'Listen'}
					</Button>
					<Button
						href={resolve(`/concerts/[id]/share${writePicks(picked)}`, { id: concert.id })}
						variant="outline"
						size="lg"
						class="h-11 flex-1"
					>
						{shareText(picked.length)}
					</Button>
				</div>
				{#if listenError}
					<p class="mt-2 text-sm text-destructive">{listenError}</p>
				{/if}
				{#if deleteError}
					<p class="mt-2 text-sm text-destructive">{deleteError}</p>
				{/if}

				<section class="mt-8">
					<div class="mb-3 flex items-baseline justify-between">
						<div class="flex items-baseline gap-3">
							<h2 class="text-2xl font-bold">Setlist</h2>
							{#if (editing ? draftCount : songCount) > 0}
								<span class="text-muted-foreground">{editing ? draftCount : songCount} songs</span>
							{/if}
						</div>
						<button
							onclick={editing ? cancelEditing : startEditing}
							disabled={saving}
							class="font-semibold text-primary"
						>
							{editing ? 'Cancel' : 'Edit'}
						</button>
					</div>

					{#if editing}
						<!-- EDIT MODE: every song shows, with remove on the left and move up/down on the right -->
						{#each draft as set, setIndex (setIndex)}
							{#if set.songs.length > 0 && setLabel(set)}
								<p class="mt-4 text-xs font-semibold tracking-wide text-muted-foreground">
									{setLabel(set)}
								</p>
							{/if}
							<ol>
								{#each set.songs as song, songIndex (songIndex)}
									<li class="flex items-center gap-2 border-b border-border py-2">
										<button
											onclick={() => removeSong(setIndex, songIndex)}
											aria-label={'Remove ' + song.name}
											class="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:text-destructive active:text-destructive"
										>
											<TrashIcon class="size-4" />
										</button>
										<span class="w-6 text-right text-muted-foreground">
											{songNumber(setIndex, songIndex)}
										</span>
										<span class="flex-1 truncate">{song.name}</span>
										<button
											onclick={() => moveSong(setIndex, songIndex, -1)}
											disabled={songIndex === 0}
											aria-label={'Move ' + song.name + ' up'}
											class="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground disabled:opacity-30"
										>
											<ArrowUpIcon class="size-4" />
										</button>
										<button
											onclick={() => moveSong(setIndex, songIndex, 1)}
											disabled={songIndex === set.songs.length - 1}
											aria-label={'Move ' + song.name + ' down'}
											class="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground disabled:opacity-30"
										>
											<ArrowDownIcon class="size-4" />
										</button>
									</li>
								{/each}
							</ol>
						{/each}

						{#if addingSong}
							<div class="flex items-center gap-2 border-b border-border py-2">
								<span class="size-9 shrink-0"></span>
								<!-- empty spot so it lines up with the trash cans -->
								<span class="w-6 text-right text-muted-foreground">{draftCount + 1}</span>
								<input
									use:focusOnMount
									bind:value={newSongName}
									onkeydown={onNewSongKeydown}
									placeholder="Song title"
									maxlength="200"
									aria-label="New song title"
									class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/60"
								/>
								<button
									onclick={addSong}
									disabled={!newSongName.trim()}
									aria-label="Add song"
									class="flex size-9 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-white/10 disabled:opacity-30"
								>
									<CheckIcon class="size-4" />
								</button>
								<button
									onclick={stopAddingSong}
									aria-label="Stop adding songs"
									class="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
								>
									<XIcon class="size-4" />
								</button>
							</div>
						{:else}
							<button
								onclick={startAddingSong}
								class="flex w-full items-center gap-2 border-b border-border py-2 text-muted-foreground transition-colors hover:text-foreground"
							>
								<span class="flex size-9 shrink-0 items-center justify-center">
									<PlusIcon class="size-4" />
								</span>
								<span>Add a song</span>
							</button>
						{/if}

						{#if draftCount === 0 && !addingSong}
							<p class="mt-3 text-muted-foreground">No songs in this setlist yet.</p>
						{/if}

						{#if saveError}
							<p class="mt-3 text-sm text-destructive">{saveError}</p>
						{/if}

						<div class="mt-4 flex gap-3">
							<Button
								onclick={cancelEditing}
								disabled={saving}
								variant="outline"
								size="lg"
								class="h-11 flex-1"
							>
								Cancel
							</Button>
							<Button onclick={saveEdits} disabled={saving} size="lg" class="h-11 flex-1">
								{saving ? 'Saving…' : 'Save changes'}
							</Button>
						</div>
					{:else}
						<!-- NORMAL MODE: same as before -->
						{#each numberedSets as set, i (i)}
							<!-- only the first 5 songs show until you expand, so later set headings wait too -->
							{#if set.label && (showAllSongs || (set.songs[0]?.number ?? 0) <= 5)}
								<p class="mt-4 text-xs font-semibold tracking-wide text-muted-foreground">
									{set.label}
								</p>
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
							<p class="text-muted-foreground">No setlist saved for this concert.</p>
						{/each}

						{#if songCount > 5}
							<button
								onclick={() => (showAllSongs = !showAllSongs)}
								class="mt-4 flex items-center gap-1 font-semibold text-primary"
							>
								{#if showAllSongs}
									Show less
									<CaretUpIcon class="size-4" />
								{:else}
									Show all {songCount} songs
									<CaretDownIcon class="size-4" />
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
							<ArrowSquareOutIcon class="size-3.5" />
						</a>
					{/if}
				</section>
			</div>

			<div>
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

					{#if concert.photoUrls.length > 0}
						<p class="mb-3 text-sm text-muted-foreground">
							Check up to {MAX_PHOTOS} photos to put on your share image
						</p>
					{/if}

					<div class="grid grid-cols-3 gap-2">
						{#each concert.photoUrls as url, i (url)}
							{@const isPicked = picked.includes(i)}
							<div class="relative">
								<button
									onclick={() => openPhoto(i)}
									aria-label={'Open photo ' + (i + 1)}
									class="block w-full"
								>
									<img src={url} alt="" class="aspect-square w-full rounded-xl object-cover" />
								</button>
								<!-- the button is bigger than the circle so it's easier to tap -->
								<button
									onclick={() => togglePhoto(i)}
									disabled={!isPicked && picked.length >= MAX_PHOTOS}
									aria-pressed={isPicked}
									aria-label="Share photo {i + 1}"
									class="absolute top-0 right-0 p-2 disabled:opacity-40"
								>
									<span
										class="flex size-6 items-center justify-center rounded-full border-2 {isPicked
											? 'border-primary bg-primary text-primary-foreground'
											: 'border-white bg-black/40'}"
									>
										{#if isPicked}
											<CheckIcon class="size-4" />
										{/if}
									</span>
								</button>
							</div>
						{/each}
						<button
							onclick={pickPhotos}
							disabled={uploading}
							aria-label="Add photos"
							class="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-border text-muted-foreground"
						>
							<PlusIcon class="size-6" />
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

				{#if concert.ticketUrl}
					<section class="mt-8">
						<h2 class="mb-3 text-2xl font-bold">Your ticket</h2>
						<button onclick={openTicket} aria-label="Open ticket" class="w-full">
							<img src={concert.ticketUrl} alt="Your ticket" class="w-full rounded-xl" />
						</button>
					</section>
				{/if}
			</div>
		</div>
	</main>

	<div class="hidden md:block">
		<NavBar />
	</div>

	<PhotoViewer
		bind:open={viewerOpen}
		url={viewerUrl}
		title={viewerKey ? 'Photo' : 'Ticket'}
		deleting={deletingPhoto}
		error={photoError}
		onDelete={handleDeletePhoto}
	/>
</div>
