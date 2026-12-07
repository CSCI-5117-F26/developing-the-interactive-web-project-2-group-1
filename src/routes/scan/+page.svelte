<script lang="ts">
	// scan a ticket: take a picture with the camera, then we read it.
	// right now this just gets the photo, reading it comes later
	import Camera from '#lib/components/scan/camera.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let photo = $state<Blob | null>(null);
	let previewUrl = $state<string | null>(null);

	function usePhoto(file: Blob) {
		photo = file;
		previewUrl = URL.createObjectURL(file);
	}

	function retake() {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = null;
		previewUrl = null;
	}
</script>

<main class="mx-auto flex h-dvh max-w-md flex-col px-4 pt-4 pb-6">
	<h1 class="mb-3 text-center text-lg font-semibold">Scan your ticket</h1>

	<div class="min-h-0 flex-1">
		{#if photo && previewUrl}
			<!-- the picture we took, frozen so you can check it -->
			<img
				src={previewUrl}
				alt="Your ticket"
				class="h-full w-full rounded-3xl bg-black object-contain"
			/>
		{:else}
			<Camera oncapture={usePhoto} />
		{/if}
	</div>

	{#if photo}
		<Button variant="outline" size="lg" class="mt-4 w-full rounded-full" onclick={retake}>
			Retake
		</Button>
	{/if}
</main>
