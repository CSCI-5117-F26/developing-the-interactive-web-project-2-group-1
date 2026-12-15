<script lang="ts">
	import { resolve } from '$app/paths';
	import { ChevronLeft } from '@lucide/svelte';
	import { drawStory, loadBackground, loadStoryFonts } from '#lib/story/draw.ts';

	let { data } = $props();
	let canvas = $state<HTMLCanvasElement>();
	let fontsReady = $state(false);
	// undefined while it's loading, null if it couldn't load
	let background = $state.raw<HTMLImageElement | null>();

	$effect(() => {
		// if a font doesn't load, still draw with whatever the browser has
		loadStoryFonts(data.concert).finally(() => (fontsReady = true));
	});

	$effect(() => {
		loadBackground().then((image) => (background = image));
	});

	$effect(() => {
		if (canvas && fontsReady && background !== undefined) {
			drawStory(canvas, data.concert, background);
		}
	});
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
	</div>

	<canvas
		bind:this={canvas}
		aria-label="Share image for {data.concert.artist}"
		class="aspect-9/16 w-full rounded-2xl bg-card"
	></canvas>
</main>
