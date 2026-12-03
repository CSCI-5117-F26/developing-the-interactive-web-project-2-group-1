<script lang="ts">
	// rough test page for the ticket scanner. pick or take a photo, we shrink it,
	// send it to /api/scan and show what came back

	let preview = $state<string | null>(null);
	let scanning = $state(false);
	let result = $state<unknown>(null);
	let errorMsg = $state<string | null>(null);

	// copied from Blake's upload.ts on the object-storage branch, remove this once that's merged.
	// phone photos are huge and Vercel won't take anything over 4.5 MB, so shrink them first
	async function resizeImage(file: File, maxEdge = 1600, quality = 0.85): Promise<Blob> {
		const bitmap = await createImageBitmap(file);
		const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(bitmap.width * scale);
		canvas.height = Math.round(bitmap.height * scale);
		canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		bitmap.close();
		return new Promise((resolve, reject) =>
			canvas.toBlob(
				(blob) => (blob ? resolve(blob) : reject(new Error("Couldn't shrink that image"))),
				'image/jpeg',
				quality
			)
		);
	}

	async function onPick(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;

		result = null;
		errorMsg = null;
		if (preview) URL.revokeObjectURL(preview);
		preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;

		// PDFs go up as they are. for photos we try to shrink them, but some browsers
		// can't read iPhone HEIC files, so if that fails just send the original
		let upload: Blob = file;
		if (file.type.startsWith('image/')) {
			try {
				upload = await resizeImage(file);
			} catch {
				upload = file;
			}
		}

		const form = new FormData();
		form.append('file', upload, file.name);

		scanning = true;
		try {
			const res = await fetch('/api/scan', { method: 'POST', body: form });
			const body = await res.json().catch(() => null);
			if (!res.ok) throw new Error(body?.message ?? `Scan failed (${res.status})`);
			result = body;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			scanning = false;
		}
	}
</script>

<main>
	<h1>Scan a ticket</h1>
	<p>Take a photo of a ticket or wristband, or pick a screenshot or PDF.</p>

	<!-- capture="environment" opens the back camera straight away on phones -->
	<label class="pick">
		{scanning ? 'Scanning…' : 'Choose photo'}
		<input
			type="file"
			accept="image/*,application/pdf"
			capture="environment"
			onchange={onPick}
			disabled={scanning}
		/>
	</label>

	{#if preview}
		<img src={preview} alt="The ticket you picked" />
	{/if}

	{#if errorMsg}
		<p class="error">{errorMsg}</p>
	{/if}

	{#if result}
		<h2>What we got</h2>
		<pre>{JSON.stringify(result, null, 2)}</pre>
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1rem;
		font-family: system-ui, sans-serif;
	}
	.pick {
		display: inline-block;
		padding: 0.75rem 1.25rem;
		border-radius: 0.5rem;
		background: #222;
		color: white;
		cursor: pointer;
	}
	.pick input {
		display: none;
	}
	img {
		display: block;
		max-width: 100%;
		max-height: 50vh;
		margin: 1rem 0;
		border-radius: 0.5rem;
	}
	pre {
		background: #f4f4f4;
		padding: 1rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		font-size: 0.85rem;
	}
	.error {
		color: #b00020;
	}
</style>
