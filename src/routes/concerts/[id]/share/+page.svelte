<script lang="ts">
	import { resolve } from '$app/paths';
	import { ChevronLeft, Download } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { loadArt, loadImage, type StoryArt } from '#lib/story/art.ts';
	import { drawStory, loadStoryFonts } from '#lib/story/draw.ts';

	let { data } = $props();
	let canvas = $state<HTMLCanvasElement>();
	let fontsReady = $state(false);
	let art = $state.raw<StoryArt>();
	// undefined while it's loading, null if there isn't one
	let photo = $state.raw<HTMLImageElement | null>();
	let photoError = $state('');
	let drawn = $state(false);
	let saveError = $state('');

	$effect(() => {
		// if a font doesn't load, still draw with whatever the browser has
		loadStoryFonts(data.concert).finally(() => (fontsReady = true));
	});

	$effect(() => {
		loadArt().then((images) => (art = images));
	});

	$effect(() => {
		if (!data.hasPhoto) {
			photo = null;
			return;
		}
		// just the first photo for now
		loadImage(resolve('/concerts/[id]/photos/[number]', { id: data.id, number: '0' })).then(
			(image) => {
				photo = image;
				if (!image) photoError = "Couldn't load your photo, so it's not on the image";
			}
		);
	});

	$effect(() => {
		if (canvas && fontsReady && art && photo !== undefined) {
			drawStory(canvas, data.concert, art, photo);
			drawn = true;
		}
	});

	async function save() {
		if (!canvas) return;
		saveError = '';

		const blob = await new Promise<Blob | null>((done) => canvas!.toBlob(done, 'image/png'));
		if (!blob) {
			saveError = "Couldn't save the image, try again";
			return;
		}

		// file names can't have these characters, and bands like AC/DC do
		const artist = data.concert.artist.replace(/[\\/:*?"<>|]/g, '-');
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = artist + ' ' + data.concert.date + '.png';
		link.click();
		// Safari needs a bit of time to start the download before the link goes away
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
	}
</script>

<svelte:head><title>Share {data.concert.artist}</title></svelte:head>

<div
	class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-primary/30 to-transparent"
></div>

<main class="relative mx-auto max-w-md px-5 pt-4 pb-10">
	<div class="mb-5 flex items-center gap-3">
		<a
			href={resolve('/concerts/[id]', { id: data.id })}
			aria-label="Back to concert"
			class="flex size-10 items-center justify-center rounded-full bg-card"
		>
			<ChevronLeft class="size-6" />
		</a>
		<h1 class="text-2xl font-bold">Share your night</h1>
		<Button onclick={save} disabled={!drawn} size="lg" class="ml-auto h-10 px-4">
			<Download />
			Save
		</Button>
	</div>

	{#if saveError}
		<p class="mb-3 text-sm text-destructive">{saveError}</p>
	{/if}

	{#if photoError}
		<p class="mb-3 text-sm text-destructive">{photoError}</p>
	{/if}

	<canvas
		bind:this={canvas}
		aria-label="Share image for {data.concert.artist}"
		class="aspect-9/16 w-full rounded-2xl bg-card"
	></canvas>
</main>
