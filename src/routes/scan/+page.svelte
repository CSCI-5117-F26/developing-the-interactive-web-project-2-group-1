<script lang="ts">
	// scan a ticket: take a picture with the camera (or upload one), then we send it
	// to /api/scan and Gemini reads the details off it
	import { resolve } from '$app/paths';
	import { ImageUp, LoaderCircle, RotateCcw } from '@lucide/svelte';
	import AppHeader from '#lib/components/app-header.svelte';
	import Camera from '#lib/components/scan/camera.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { resizeImage } from '#lib/upload.js';
	import type { ConcertScan } from '#lib/server/scan.js';

	// which part of the flow we're on
	//   camera  -> nothing picked yet
	//   reading -> photo sent, waiting on Gemini
	//   failed  -> something went wrong (message in errorMsg)
	//   read    -> got the details back
	let step = $state<'camera' | 'reading' | 'failed' | 'read'>('camera');
	let cameraStatus = $state<'starting' | 'live' | 'denied' | 'unavailable'>('starting');

	// the photo (or pdf) we're scanning, plus a preview url to show it
	let photo = $state<Blob | null>(null);
	let previewUrl = $state<string | null>(null);

	let scan = $state<ConcertScan | null>(null);
	let errorMsg = $state('');
	let notATicket = $state(false);

	let fileInput = $state<HTMLInputElement>();
	let request: AbortController | null = null;

	// same limit as the server, Vercel won't take anything over 4.5 MB
	const MAX_BYTES = 4 * 1024 * 1024;

	function usePhoto(file: Blob) {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = file;
		// pdfs can't be shown as an image, so no preview for those
		previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
		readTicket();
	}

	function onUpload(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (file) usePhoto(file);
	}

	// uploads can be huge straight off a phone, so shrink them like the camera does.
	// camera photos are already small, and pdfs can't be resized so they go as-is
	async function shrink(file: Blob): Promise<Blob> {
		if (!(file instanceof File) || !file.type.startsWith('image/')) return file;
		try {
			return await resizeImage(file, 1600);
		} catch {
			// some browsers can't open iphone heic photos, but Gemini can, so just send the original
			return file;
		}
	}

	async function readTicket() {
		if (!photo) return;
		step = 'reading';
		notATicket = false;
		errorMsg = '';

		request?.abort();
		const thisRequest = new AbortController();
		request = thisRequest;
		// Gemini usually answers in a few seconds, if it's taking a minute something's stuck
		const timer = setTimeout(() => thisRequest.abort('timeout'), 60_000);

		try {
			const file = await shrink(photo);
			if (file.size > MAX_BYTES) {
				throw new Error('That file is too big, try a screenshot or a smaller photo');
			}

			const form = new FormData();
			form.append('file', file);
			const res = await fetch('/api/scan', {
				method: 'POST',
				body: form,
				signal: thisRequest.signal
			});
			if (!res.ok) {
				const { message } = await res.json().catch(() => ({ message: '' }));
				throw new Error(message || "Couldn't read that ticket, try again");
			}

			const result: ConcertScan = await res.json();
			if (thisRequest !== request) return; // they retook the photo while we were waiting

			if (!result.is_concert) {
				notATicket = true;
				step = 'failed';
				return;
			}
			scan = result;
			step = 'read';
		} catch (err) {
			// cancelled because they hit Retake, nothing to show
			if (thisRequest.signal.aborted && thisRequest.signal.reason !== 'timeout') return;
			errorMsg = thisRequest.signal.aborted
				? 'That took too long. The scanner might be busy, try again in a minute'
				: err instanceof Error
					? err.message
					: "Couldn't read that ticket, try again";
			step = 'failed';
		} finally {
			clearTimeout(timer);
		}
	}

	function retake() {
		request?.abort();
		request = null;
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = null;
		previewUrl = null;
		scan = null;
		step = 'camera';
		if (fileInput) fileInput.value = '';
	}
</script>

<main class="mx-auto flex h-dvh max-w-md flex-col px-4 pt-2 pb-6">
	<AppHeader title="Scan your ticket" backHref={resolve('/concerts')} />

	<div class="relative mt-2 min-h-0 flex-1">
		{#if photo}
			<!-- the picture we took, frozen while we read it -->
			<div
				class="flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-black"
			>
				{#if previewUrl}
					<img src={previewUrl} alt="Your ticket" class="h-full w-full object-contain" />
				{:else}
					<p class="text-white/70">PDF</p>
				{/if}
			</div>

			{#if step === 'reading'}
				<div
					class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-black/60 text-white"
				>
					<LoaderCircle class="size-10 animate-spin text-primary" />
					<p class="font-medium">Reading your ticket…</p>
				</div>
			{:else if step === 'failed'}
				<div
					class="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-3xl bg-black/75 p-6 text-center text-white"
				>
					{#if notATicket}
						<p class="font-semibold">That doesn't look like a concert ticket</p>
						<p class="text-sm text-white/70">
							Try a clearer photo of the ticket, a screenshot, or the confirmation email.
						</p>
					{:else}
						<p class="font-semibold">Couldn't read your ticket</p>
						<p class="text-sm text-white/70">{errorMsg}</p>
					{/if}
				</div>
			{/if}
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

	{#if step === 'read' && scan}
		<!-- just showing what came back for now, this turns into the editable form next -->
		<dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl bg-card p-4 text-sm">
			<dt class="text-muted-foreground">Artist</dt>
			<dd>{scan.artist ?? '—'}</dd>
			<dt class="text-muted-foreground">Date</dt>
			<dd>{scan.date ?? '—'}</dd>
			<dt class="text-muted-foreground">Venue</dt>
			<dd>{scan.venue ?? '—'}</dd>
			<dt class="text-muted-foreground">City</dt>
			<dd>{scan.city ?? '—'}</dd>
		</dl>
	{/if}

	<div class="mt-4 flex flex-col gap-3">
		{#if step === 'failed'}
			{#if !notATicket}
				<!-- same photo again, usually works if Gemini was just busy -->
				<Button size="lg" class="w-full rounded-full" onclick={readTicket}>Try again</Button>
			{/if}
			<Button variant="outline" size="lg" class="w-full rounded-full" onclick={retake}>
				<RotateCcw class="size-4" />
				Retake photo
			</Button>
		{:else if photo}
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
