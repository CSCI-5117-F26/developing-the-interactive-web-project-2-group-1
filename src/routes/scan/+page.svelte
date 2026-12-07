<script lang="ts">
	// scan a ticket: take a picture with the camera (or upload one), then we read it.
	// right now this just gets the photo, reading it comes in the next step
	import { resolve } from '$app/paths';
	import { ImageUp, RotateCcw } from '@lucide/svelte';
	import AppHeader from '#lib/components/app-header.svelte';
	import Camera from '#lib/components/scan/camera.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let cameraStatus = $state<'starting' | 'live' | 'denied' | 'unavailable'>('starting');

	// the photo (or pdf) we're going to scan, plus a preview url to show it
	let photo = $state<Blob | null>(null);
	let previewUrl = $state<string | null>(null);

	let fileInput = $state<HTMLInputElement>();

	function usePhoto(file: Blob) {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = file;
		// pdfs can't be shown as an image, so no preview for those
		previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
	}

	function onUpload(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (file) usePhoto(file);
	}

	function retake() {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = null;
		previewUrl = null;
		if (fileInput) fileInput.value = '';
	}
</script>

<main class="mx-auto flex h-dvh max-w-md flex-col px-4 pt-2 pb-6">
	<AppHeader title="Scan your ticket" backHref={resolve('/concerts')} />

	<div class="relative mt-2 min-h-0 flex-1">
		{#if photo}
			<!-- the picture we took, frozen so you can check it -->
			<div
				class="flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-black"
			>
				{#if previewUrl}
					<img src={previewUrl} alt="Your ticket" class="h-full w-full object-contain" />
				{:else}
					<p class="text-white/70">PDF ready to scan</p>
				{/if}
			</div>
		{:else}
			<Camera bind:status={cameraStatus} oncapture={usePhoto} />

			{#if cameraStatus === 'live'}
				<!-- dashed box to line the ticket up in. just a guide, we use the whole photo -->
				<div
					class="pointer-events-none absolute inset-x-6 top-1/2 aspect-[16/9] -translate-y-1/2 rounded-2xl border-2 border-dashed border-white/70"
				></div>
				<p
					class="pointer-events-none absolute inset-x-0 top-6 text-center text-sm font-medium text-white drop-shadow"
				>
					Fit the ticket inside the box
				</p>
			{/if}
		{/if}
	</div>

	<div class="mt-4 flex flex-col gap-3">
		{#if photo}
			<Button variant="outline" size="lg" class="w-full rounded-full" onclick={retake}>
				<RotateCcw class="size-4" />
				Retake
			</Button>
		{:else}
			<!-- for screenshots of mobile tickets, email pdfs, or if the camera won't work -->
			<Button
				variant={cameraStatus === 'live' ? 'outline' : 'default'}
				size="lg"
				class="w-full rounded-full"
				onclick={() => fileInput?.click()}
			>
				<ImageUp class="size-4" />
				Upload a photo or screenshot instead
			</Button>
		{/if}

		<a
			href={resolve('/concerts')}
			class="py-2 text-center text-sm text-muted-foreground hover:text-foreground"
		>
			Cancel
		</a>
	</div>

	<input
		bind:this={fileInput}
		type="file"
		accept="image/*,application/pdf"
		class="hidden"
		onchange={onUpload}
	/>
</main>
