<script lang="ts">
	import { resolve } from '$app/paths';
	import { CaretLeftIcon, DownloadSimpleIcon, ShareNetworkIcon } from 'phosphor-svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { loadArt, loadImage, type StoryArt } from '#lib/story/art.ts';
	import { drawStory, loadStoryFonts } from '#lib/story/draw.ts';
	import type { StoryPhoto } from '#lib/story/photos.ts';
	import { MAX_PHOTOS, writePicks } from '#lib/story/picks.ts';
	import { STYLES } from '#lib/story/styles/index.ts';

	let { data } = $props();
	let canvas = $state<HTMLCanvasElement>();
	let style = $state.raw(STYLES[0]);
	let art = $state.raw<StoryArt>();
	// number is which of the concert's photos it is, null for artist pictures
	type PickedPhoto = StoryPhoto & { number: number | null };
	// the main photo is first. undefined while they're loading
	let photos = $state<PickedPhoto[]>();
	let artistPhotos = $state<PickedPhoto[]>([]);
	let editing = $state<PickedPhoto>();
	let photoError = $state('');
	let drawn = $state(false);
	let saveError = $state('');
	let canShare = $state(false);

	// swaps it with the main photo so the other ones stay where they are
	function makeMain(photo: PickedPhoto) {
		if (!photos) return;
		photos[photos.indexOf(photo)] = photos[0];
		photos[0] = photo;
	}

	// adds an artist picture, or takes it off if it's already on there
	function toggleArtist(photo: PickedPhoto) {
		if (!photos) return;
		if (photos.includes(photo)) {
			photos = photos.filter((other) => other !== photo);
			if (editing === photo) editing = undefined;
		} else {
			photos.push(photo);
		}
	}

	$effect(() => {
		if (!photos) return;
		let changed = false;
		Promise.all([
			loadArt(style, photos.length),
			// if a font doesn't load, still draw with whatever the browser has
			loadStoryFonts(style, data.concert).catch(() => {})
		]).then(([images]) => {
			// skip it if another style got picked while this one was loading
			if (!changed) art = images;
		});
		return () => (changed = true);
	});

	$effect(() => {
		const { id, picked, hasPhotos } = data;
		const own = picked.map((number) =>
			resolve('/concerts/[id]/photos/[number]', { id, number: String(number) })
		);
		Promise.all(own.map(loadImage)).then((images) => {
			// everything starts cropped to the middle
			const loaded = images.flatMap((image, i) =>
				image ? [{ image, crop: 0.5, number: picked[i] }] : []
			);
			const missing = images.length - loaded.length;
			if (missing > 0) {
				photoError = `Couldn't load ${missing} of your photos, so the image doesn't have ${missing === 1 ? 'it' : 'them'}`;
			}
			if (hasPhotos) photos = loaded;
		});

		data.artistPhotos
			.then((urls) => Promise.all(urls.map(loadImage)))
			.then((images) => {
				artistPhotos = images.flatMap((image) =>
					image ? [{ image, crop: 0.5, number: null }] : []
				);
				// start with one on there if they don't have any of their own
				if (!hasPhotos) photos = artistPhotos.slice(0, 1);
			});
	});

	$effect(() => {
		// right after adding or removing a photo, the frames for the new amount are still loading
		if (canvas && art && photos?.length === art.photoCount) {
			drawStory(canvas, data.concert, art, photos);
			drawn = true;
		}
	});

	// the share menu is only for phones. some laptops have one too, but saving is easier there
	$effect(() => {
		const files = [new File([], 'test.png', { type: 'image/png' })];
		canShare = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files });
	});

	async function makeFile() {
		saveError = '';
		const blob = await new Promise<Blob | null>((done) => canvas!.toBlob(done, 'image/png'));
		if (!blob) {
			saveError = "Couldn't make the image, try again";
			return;
		}
		// file names can't have these characters, and bands like AC/DC do
		const artist = data.concert.artist.replace(/[\\/:*?"<>|]/g, '-');
		return new File([blob], artist + ' ' + data.concert.date + '.png', { type: 'image/png' });
	}

	async function save() {
		const file = await makeFile();
		if (!file) return;
		const link = document.createElement('a');
		link.href = URL.createObjectURL(file);
		link.download = file.name;
		link.click();
		// Safari needs a bit of time to start the download before the link goes away
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
	}

	async function share() {
		const file = await makeFile();
		if (!file) return;
		try {
			await navigator.share({ files: [file] });
		} catch (error) {
			// closing the menu without picking anything counts as an error too
			if ((error as Error).name !== 'AbortError') {
				saveError = "Couldn't open the share menu, try saving the image instead";
			}
		}
	}
</script>

<svelte:head>
	<title>Share {data.concert.artist} | Stubd</title>
</svelte:head>

<div
	class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-primary/30 to-transparent"
></div>

<main class="relative mx-auto max-w-md px-5 pt-4 pb-10 md:max-w-4xl md:pt-24">
	<div class="mb-5 flex items-center gap-3">
		<a
			href={resolve(
				`/concerts/[id]${writePicks(photos?.flatMap((photo) => photo.number ?? []) ?? data.picked)}`,
				{ id: data.id }
			)}
			aria-label="Back to concert"
			class="flex size-10 shrink-0 items-center justify-center rounded-full bg-card"
		>
			<CaretLeftIcon class="size-6" />
		</a>
		<h1 class="text-2xl font-bold">Share your night</h1>
		<div class="ml-auto flex gap-2">
			{#if canShare}
				<Button
					onclick={save}
					disabled={!drawn}
					variant="outline"
					aria-label="Save"
					class="size-10"
				>
					<DownloadSimpleIcon />
				</Button>
				<Button onclick={share} disabled={!drawn} aria-label="Share" class="size-10">
					<ShareNetworkIcon />
				</Button>
			{:else}
				<Button onclick={save} disabled={!drawn} size="lg" class="h-10 px-4">
					<DownloadSimpleIcon />
					Save
				</Button>
			{/if}
		</div>
	</div>

	{#if saveError}
		<p class="mb-3 text-sm text-destructive">{saveError}</p>
	{/if}

	{#if photoError}
		<p class="mb-3 text-sm text-destructive">{photoError}</p>
	{/if}

	<div class="md:grid md:grid-cols-2 md:gap-10">
		<div>
			<p class="mb-2 text-sm text-muted-foreground">
				Style: <span class="text-foreground">{style.name}</span>
			</p>
			<div class="mb-4 grid grid-cols-6 gap-2">
				{#each STYLES as option (option.name)}
					<button
						onclick={() => (style = option)}
						aria-pressed={style === option}
						aria-label={option.name}
						class="overflow-hidden rounded-lg border-3 {style === option
							? 'border-primary'
							: 'border-transparent'}"
					>
						<img src="{option.folder}preview.jpg" alt="" class="aspect-9/16 w-full object-cover" />
					</button>
				{/each}
			</div>

			{#if photos && artistPhotos.length > 0}
				<p class="mb-2 text-sm text-muted-foreground">Tap to add or remove artist pictures</p>
				<div class="mb-4 grid grid-cols-6 gap-2">
					{#each artistPhotos as photo, i (photo)}
						<button
							onclick={() => toggleArtist(photo)}
							disabled={photos.length >= MAX_PHOTOS && !photos.includes(photo)}
							aria-pressed={photos.includes(photo)}
							aria-label="Artist picture {i + 1}"
							class="overflow-hidden rounded-lg border-3 disabled:opacity-40 {photos.includes(photo)
								? 'border-primary'
								: 'border-transparent'}"
						>
							<img
								src={photo.image.src}
								alt=""
								crossorigin="anonymous"
								class="aspect-square w-full object-cover"
							/>
						</button>
					{/each}
				</div>
			{/if}

			{#if photos && photos.length > 0}
				<p class="mb-2 text-sm text-muted-foreground">Tap a photo to move its crop</p>
				<div class="mb-4 grid grid-cols-6 gap-2">
					{#each photos as photo, i (photo)}
						<button
							onclick={() => (editing = photo)}
							aria-pressed={editing === photo}
							aria-label="Edit photo {i + 1}"
							class="overflow-hidden rounded-lg border-3 {editing === photo
								? 'border-primary'
								: 'border-transparent'}"
						>
							<img
								src={photo.image.src}
								alt=""
								crossorigin="anonymous"
								class="aspect-square w-full object-cover"
							/>
						</button>
					{/each}
				</div>

				{#if editing}
					<div class="mb-4 flex h-9 items-center gap-3">
						<input
							type="range"
							min="0"
							max="1"
							step="0.01"
							bind:value={editing.crop}
							aria-label="Move the crop"
							class="min-w-0 flex-1 accent-primary"
						/>
						{#if editing !== photos[0]}
							<Button onclick={() => makeMain(editing!)} variant="outline">Make main</Button>
						{/if}
					</div>
				{/if}
			{/if}
		</div>

		<canvas
			bind:this={canvas}
			aria-label="Share image for {data.concert.artist}"
			class="aspect-9/16 w-full rounded-2xl bg-card md:sticky md:top-24 md:mx-auto md:w-[clamp(14rem,calc((100dvh-12rem)*9/16),100%)]"
		></canvas>
	</div>
</main>

<div class="hidden md:block">
	<NavBar />
</div>
