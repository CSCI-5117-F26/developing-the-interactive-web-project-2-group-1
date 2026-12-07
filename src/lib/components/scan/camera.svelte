<script lang="ts">
	// live camera view with a shutter button. when you take a picture it hands the
	// photo back to the page as a jpeg through oncapture

	let { oncapture }: { oncapture: (photo: Blob) => void } = $props();

	let video = $state<HTMLVideoElement>();
	let stream: MediaStream | null = null;
	let live = $state(false);
	let failed = $state(false);

	// turn the camera on when this shows up, and off again when it goes away
	// (otherwise the camera light stays on after you leave the page)
	$effect(() => {
		startCamera();
		return stopCamera;
	});

	async function startCamera() {
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				// back camera on phones
				video: { facingMode: 'environment' },
				audio: false
			});
			if (video) {
				video.srcObject = stream;
				await video.play();
			}
			live = true;
		} catch {
			failed = true;
		}
	}

	function stopCamera() {
		stream?.getTracks().forEach((t) => t.stop());
		stream = null;
	}

	// grab whatever the camera is showing right now and shrink it to ~1600px,
	// same as the uploads, so it stays under Vercel's 4.5 MB limit
	async function takePhoto() {
		if (!video || !live) return;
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
	}
</script>

<div class="relative h-full w-full overflow-hidden rounded-3xl bg-black">
	<!-- iphones need playsinline + muted or the video won't play inside the page -->
	<video bind:this={video} autoplay playsinline muted class="h-full w-full object-cover"></video>

	{#if failed}
		<p class="absolute inset-0 flex items-center justify-center p-6 text-center text-white">
			Couldn't start the camera
		</p>
	{/if}

	{#if live}
		<button
			onclick={takePhoto}
			aria-label="Take photo"
			class="absolute bottom-6 left-1/2 flex size-18 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white/90"
		>
			<span class="size-14 rounded-full bg-white"></span>
		</button>
	{/if}
</div>
