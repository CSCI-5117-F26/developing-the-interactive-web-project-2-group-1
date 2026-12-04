<script lang="ts">
	// rough test page for the ticket scanner. pick or take a photo, we shrink it,
	// send it to /api/scan, then look the show up on setlist.fm
	import type { ConcertScan } from '#lib/server/scan.js';
	import type { FindResult, Setlist } from '#lib/server/setlistfm.js';

	type Candidate = FindResult['alternatives'][number];

	let preview = $state<string | null>(null);
	let scanning = $state(false);
	let scan = $state<ConcertScan | null>(null);
	let errorMsg = $state<string | null>(null);

	let lookingUp = $state(false);
	let found = $state<FindResult | null>(null);
	let picked = $state<Setlist | null>(null);
	let loadingId = $state<string | null>(null);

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

	// fetch + read the json, and turn errors (or taking way too long) into a readable message
	async function getJson(url: string, init: RequestInit = {}, timeoutMs = 60_000) {
		let res: Response;
		try {
			res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
		} catch (err) {
			if (err instanceof DOMException && err.name === 'TimeoutError') {
				throw new Error('That took too long, try again', { cause: err });
			}
			throw err;
		}
		const body = await res.json().catch(() => null);
		if (!res.ok) throw new Error(body?.message ?? `Request failed (${res.status})`);
		// if we got logged out, the server sends back the login page instead of json
		if (body === null) throw new Error('Got a weird response, are you still logged in?');
		return body;
	}

	async function onPick(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;

		scan = null;
		found = null;
		picked = null;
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
			scan = await getJson('/api/scan', { method: 'POST', body: form });
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			scanning = false;
		}

		if (scan?.is_concert && scan.artist) await lookUp(scan);
	}

	// ask setlist.fm for shows that line up with what we scanned
	async function lookUp(s: ConcertScan) {
		const params = Object.entries({ artist: s.artist, venue: s.venue, city: s.city, date: s.date })
			.filter(([, v]) => v)
			.map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
			.join('&');

		lookingUp = true;
		try {
			found = await getJson(`/api/setlist?${params}`);
			picked = found?.status === 'matched' ? found.match : null;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			lookingUp = false;
		}
	}

	// the user tapped one of the options, so load its full setlist
	async function pick(c: Candidate) {
		loadingId = c.setlist_id;
		try {
			picked = await getJson(`/api/setlist?id=${encodeURIComponent(c.setlist_id)}`);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			loadingId = null;
		}
	}

	// the best match plus the other options, all in one list to pick from
	let options = $derived<Candidate[]>(
		found ? [...(found.match ? [found.match] : []), ...found.alternatives] : []
	);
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
			disabled={scanning || lookingUp}
		/>
	</label>

	{#if preview}
		<img src={preview} alt="The ticket you picked" />
	{/if}

	{#if errorMsg}
		<p class="error">{errorMsg}</p>
	{/if}

	{#if scan}
		{#if !scan.is_concert}
			<p>That doesn't look like a concert ticket.</p>
		{:else if !scan.artist}
			<p>Couldn't read an artist off that one.</p>
		{/if}

		{#if lookingUp}
			<p>Looking it up on setlist.fm…</p>
		{/if}

		{#if found}
			{#if found.status === 'matched'}
				<h2>Found it</h2>
			{:else if found.status === 'ambiguous'}
				<h2>Which show was it?</h2>
			{:else if found.status === 'upcoming'}
				<p>This show hasn't happened yet, so there's no setlist. Try again after the date.</p>
			{:else}
				<p>Couldn't find this show on setlist.fm.</p>
			{/if}

			{#if options.length > 0}
				<ul class="options">
					{#each options as c (c.setlist_id)}
						<li>
							<button
								class:selected={picked?.setlist_id === c.setlist_id}
								onclick={() => pick(c)}
								disabled={loadingId !== null}
							>
								<strong>{c.artist}</strong>
								<span>{c.venue}, {c.city} · {c.date}</span>
								<small>{c.song_count ? `${c.song_count} songs` : 'no songs added yet'}</small>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		{/if}

		{#if picked}
			<h2>Setlist</h2>
			{#if !picked.has_setlist}
				<p>Nobody has added the songs for this show yet.</p>
			{/if}
			{#each picked.sets as set, i (i)}
				<h3>{set.name}</h3>
				<ol>
					{#each set.songs as song, j (j)}
						<li>
							{song.name}
							{#if song.cover_of}<small>({song.cover_of} cover)</small>{/if}
							{#if song.tape}<small>(tape)</small>{/if}
						</li>
					{/each}
				</ol>
			{/each}
			{#if picked.url}
				<!-- external link, so the svelte link rule doesn't apply -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<p><a href={picked.url} target="_blank" rel="noreferrer">See it on setlist.fm</a></p>
			{/if}
		{/if}

		<details>
			<summary>Raw scan result</summary>
			<pre>{JSON.stringify(scan, null, 2)}</pre>
		</details>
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
	.options {
		list-style: none;
		padding: 0;
	}
	.options button {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		width: 100%;
		margin-bottom: 0.5rem;
		padding: 0.75rem;
		text-align: left;
		border: 1px solid #ccc;
		border-radius: 0.5rem;
		background: white;
		cursor: pointer;
	}
	.options button.selected {
		border-color: #222;
		background: #f4f4f4;
	}
	pre {
		background: #f4f4f4;
		padding: 1rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		font-size: 0.85rem;
	}
	small {
		color: #666;
	}
	.error {
		color: #b00020;
	}
</style>
