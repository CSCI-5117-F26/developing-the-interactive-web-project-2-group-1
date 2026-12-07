<script lang="ts">
	// live camera view with a shutter button. when you take a picture it hands the
	// photo back to the page as a jpeg through oncapture

	type Status = 'starting' | 'live' | 'denied' | 'unavailable';

	let {
		oncapture,
		status = $bindable('starting')
	}: {
		oncapture: (photo: Blob) => void;
		status?: Status;
	} = $props();

	let video = $state<HTMLVideoElement>();
	let stream: MediaStream | null = null;
	let stopped = false;
	let taking = $state(false);

	// turn the camera on when this shows up, and off again when it goes away
	// (otherwise the camera light stays on after you leave the page)
	$effect(() => {
		startCamera();
		return stopCamera;
	});

	async function startCamera() {
		// no camera api at all, e.g. an old browser or a page that isn't https
		if (!navigator.mediaDevices?.getUserMedia) {
			status = 'unavailable';
			return;
		}
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				// back camera on phones, and ask for a decent resolution so the text is readable
				video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
				audio: false
			});
			// they left the page while the permission popup was still up, so shut it right back off
			if (stopped) {
				stopCamera();
				return;
			}
			if (video) {
				video.srcObject = stream;
				await video.play();
			}
			status = 'live';
		} catch (err) {
			// NotAllowedError means they said no to the permission popup
			status =
				err instanceof DOMException && err.name === 'NotAllowedError' ? 'denied' : 'unavailable';
		}
	}

	function stopCamera() {
		stopped = true;
		stream?.getTracks().forEach((t) => t.stop());
		stream = null;
	}

	// grab whatever the camera is showing right now and shrink it to ~1600px,
	// same as the uploads, so it stays under Vercel's 4.5 MB limit
	async function takePhoto() {
		if (!video || status !== 'live' || taking) return;
		taking = true;
		try {
			const maxEdge = 1600;
			const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
			const canvas = document.createElement('canvas');
			canvas.width = Math.round(video.videoWidth * scale);
			canvas.height = Math.round(video.videoHeight * scale);
			canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);

			const photo = await new Promise<Blob | null>((resolve) =>
				canvas.toBlob(resolve, 'image/jpeg', 0.85)
			);
			if (photo) oncapture(photo);
		} finally {
			taking = false;
		}
	}
</script>

<div class="relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-black">
	<!-- iphones need playsinline + muted or the video won't play inside the page -->
	<video
		bind:this={video}
		autoplay
		playsinline
		muted
		class="h-full w-full object-cover"
		class:invisible={status !== 'live'}
	></video>

	{#if status === 'starting'}
		<p class="absolute inset-0 flex items-center justify-center text-sm text-white/70">
			Starting camera…
		</p>
	{:else if status === 'denied'}
		<div
			class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white"
		>
			<p class="font-semibold">Camera access is blocked</p>
			<p class="text-sm text-white/70">
				Allow camera access in your browser settings, or upload a photo instead.
			</p>
		</div>
	{:else if status === 'unavailable'}
		<div
			class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white"
		>
			<p class="font-semibold">No camera available</p>
			<p class="text-sm text-white/70">
				You can still upload a photo or screenshot of your ticket.
			</p>
		</div>
	{/if}

	{#if status === 'live'}
		<!-- shutter button, styled like a phone camera's -->
		<button
			onclick={takePhoto}
			disabled={taking}
			aria-label="Take photo"
			class="absolute bottom-6 left-1/2 flex size-18 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white/90 transition active:scale-95 disabled:opacity-60"
		>
			<span class="size-14 rounded-full bg-white"></span>
		</button>
	{/if}
</div>
