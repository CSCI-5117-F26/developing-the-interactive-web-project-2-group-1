<script lang="ts">
	// scan a ticket: take a picture with the camera (or upload one), then we send it
	// to /api/scan and Gemini reads the details off it. then they check what it read
	// and pick the right show from setlist.fm
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { canUploadTicket, saveConcert, uploadTicket } from '#lib/save-concert.ts';
	import { ArrowCounterClockwiseIcon, CircleNotchIcon, UploadSimpleIcon } from 'phosphor-svelte';
	import AppHeader from '#lib/components/app-header.svelte';
	import Camera from '#lib/components/scan/camera.svelte';
	import ShowDetailsForm, {
		type FieldHints,
		type ShowDetails
	} from '#lib/components/scan/show-details-form.svelte';
	import ConfirmShow, { type ShowChoice } from '#lib/components/scan/confirm-show.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { resizeImage } from '#lib/upload.js';
	import type { ConcertScan } from '#lib/server/scan.js';

	// which part of the flow we're on
	//   camera  -> nothing picked yet
	//   reading -> photo sent, waiting on Gemini
	//   failed  -> something went wrong (message in errorMsg)
	//   check   -> "does this look right?" form
	//   pick    -> "is this your show?" from setlist.fm
	let step = $state<'camera' | 'reading' | 'failed' | 'check' | 'pick'>('camera');
	let cameraStatus = $state<'starting' | 'live' | 'denied' | 'unavailable'>('starting');

	// the photo (or pdf) we're scanning, plus a preview url to show it
	let photo = $state<Blob | null>(null);
	let previewUrl = $state<string | null>(null);

	let errorMsg = $state('');

	// what goes in the form, and notes on the fields the scan wasn't sure about
	let details = $state<ShowDetails>({ artist: '', date: '', venue: '', city: '' });
	let hints = $state<FieldHints>({});
	let scanNote = $state<string | null>(null);

	let fileInput = $state<HTMLInputElement>();
	let request: AbortController | null = null;

	// the shrunk copy we sent to Gemini, uploaded as the ticket photo when they save
	let scannedFile: Blob | null = null;

	// same limit as the server, Vercel won't take anything over 4.5 MB
	const MAX_BYTES = 4 * 1024 * 1024;

	// below this Gemini is guessing on at least one of artist/venue/date
	const UNSURE = 0.7;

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

	// turn what Gemini sent back into form values, and flag anything worth double checking
	function fillForm(scan: ConcertScan) {
		details = {
			artist: scan.artist ?? '',
			date: scan.date ?? '',
			venue: scan.venue ?? '',
			city: scan.city ?? ''
		};

		const unsure = scan.confidence < UNSURE;
		const h: FieldHints = {};
		for (const field of ['artist', 'date', 'venue', 'city'] as const) {
			if (!scan[field]) h[field] = "Couldn't find this on the ticket";
			// confidence only covers artist, venue and date
			else if (unsure && field !== 'city') h[field] = 'Not sure about this one, double check it';
		}
		hints = h;
		scanNote = scan.notes;
	}

	async function readTicket() {
		if (!photo) return;
		step = 'reading';
		errorMsg = '';

		request?.abort();
		const thisRequest = new AbortController();
		request = thisRequest;
		// Gemini usually answers in a few seconds, if it's taking a minute something's stuck
		const timer = setTimeout(() => thisRequest.abort('timeout'), 60_000);

		try {
			const file = await shrink(photo);
			scannedFile = file;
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

			if (result.is_concert) {
				fillForm(result);
			} else {
				// couldn't find a concert on it, so let them type it in instead
				details = { artist: '', date: '', venue: '', city: '' };
				hints = {};
				scanNote = "We couldn't read any concert details off that, so fill them in yourself.";
			}
			step = 'check';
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

	function findShow(confirmed: ShowDetails) {
		details = confirmed;
		step = 'pick';
	}

	// if this throws, the pick-show screen shows the error
	async function save(choice: ShowChoice) {
		// pdfs (and heic photos the browser couldn't convert) can't go in R2, so those save without a photo
		const key =
			scannedFile && canUploadTicket(scannedFile) ? await uploadTicket(scannedFile) : null;
		await saveConcert(choice, key);
		// TODO: go to the new concert's page once that's built, the list for now
		await goto(resolve('/concerts'));
	}

	function retake() {
		request?.abort();
		request = null;
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		photo = null;
		previewUrl = null;
		scannedFile = null;
		step = 'camera';
		if (fileInput) fileInput.value = '';
	}
</script>

<svelte:head>
	<title>Scan a ticket | Stubd</title>
</svelte:head>

{#if step === 'pick'}
	<main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-2 pb-6">
		<AppHeader title="Find your concert" onback={() => (step = 'check')} />
		<ConfirmShow {details} onchoose={save} onedit={() => (step = 'check')} />
	</main>
{:else if step === 'check'}
	<main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-2 pb-6">
		<AppHeader title="Does this look right?" onback={retake} />

		<!-- small copy of the ticket so they can compare it with the form -->
		<div class="mt-2 flex items-center gap-4">
			<div
				class="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black"
			>
				{#if previewUrl}
					<img src={previewUrl} alt="Your ticket" class="h-full w-full object-cover" />
				{:else}
					<span class="text-xs text-white/70">PDF</span>
				{/if}
			</div>
			<p class="text-sm text-muted-foreground">
				{scanNote ?? "Here's what we read off your ticket. Fix anything that's wrong."}
			</p>
		</div>

		<div class="mt-6">
			<ShowDetailsForm
				bind:details
				{hints}
				submitLabel="Looks good, find my concert"
				onsubmit={findShow}
			>
				{#snippet extra()}
					<Button variant="outline" size="lg" class="w-full rounded-full" onclick={retake}>
						<ArrowCounterClockwiseIcon class="size-4" />
						Retake photo
					</Button>
				{/snippet}
			</ShowDetailsForm>
		</div>
	</main>
{:else}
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
						<CircleNotchIcon class="size-10 animate-spin text-primary" />
						<p class="font-medium">Reading your ticket…</p>
					</div>
				{:else if step === 'failed'}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-3xl bg-black/75 p-6 text-center text-white"
					>
						<p class="font-semibold">Couldn't read your ticket</p>
						<p class="text-sm text-white/70">{errorMsg}</p>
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

		<div class="mt-4 flex flex-col gap-3">
			{#if step === 'failed'}
				<!-- same photo again, usually works if Gemini was just busy -->
				<Button size="lg" class="w-full rounded-full" onclick={readTicket}>Try again</Button>
				<Button variant="outline" size="lg" class="w-full rounded-full" onclick={retake}>
					<ArrowCounterClockwiseIcon class="size-4" />
					Retake photo
				</Button>
				<a
					href={resolve('/search')}
					class="py-2 text-center text-sm text-muted-foreground hover:text-foreground"
				>
					Enter it manually
				</a>
			{:else if photo}
				<Button variant="outline" size="lg" class="w-full rounded-full" onclick={retake}>
					<ArrowCounterClockwiseIcon class="size-4" />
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
					<UploadSimpleIcon class="size-4" />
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
	</main>
{/if}

<input
	bind:this={fileInput}
	type="file"
	accept="image/*,application/pdf"
	class="hidden"
	onchange={onUpload}
/>
