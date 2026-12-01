<script lang="ts">
	import { PUBLIC_R2_URL } from '$app/env/public';
	import { invalidateAll } from '$app/navigation';
	import { uploadPhoto } from '#lib/upload.ts';

	let { data } = $props();

	type Result = { name: string; originalKB: number; uploadedKB: number; url: string };

	let concertId = $state('');

	let status = $state('');
	let error = $state('');
	let results = $state<Result[]>([]);

	const kb = (bytes: number) => Math.round(bytes / 1024);

	async function onChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		error = '';

		for (const [i, file] of files.entries()) {
			status = `Uploading ${i + 1} of ${files.length}: ${file.name}`;
			try {
				const { key, blob } = await uploadPhoto(file, concertId);
				results.push({
					name: file.name,
					originalKB: kb(file.size),
					uploadedKB: kb(blob.size),
					url: `${PUBLIC_R2_URL.replace(/\/$/, '')}/${key}`
				});
			} catch (e) {
				error = e instanceof Error ? e.message : String(e);
				break;
			}
		}

		status = '';
		input.value = '';
		// re-run load so the photo counts update
		await invalidateAll();
	}
</script>

<h1>R2 upload test</h1>

<form method="POST" action="?/createTestConcert">
	<button>Create test concert</button>
</form>

<label>
	Concert
	<select bind:value={concertId}>
		<option value="" disabled>Pick a concert</option>
		{#each data.concerts as c (c.id)}
			<option value={c.id}>{c.label}: {c.photoCount} photos</option>
		{/each}
	</select>
</label>

<input
	type="file"
	accept="image/*"
	multiple
	onchange={onChange}
	disabled={!!status || !concertId}
/>

{#if status}<p>{status}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<ul>
	{#each results as r (r.url)}
		<li>
			<p>{r.name}: {r.originalKB} KB → {r.uploadedKB} KB</p>
			<img src={r.url} alt={r.name} />
		</li>
	{/each}
</ul>

<style>
	img {
		max-width: 100%;
		max-height: 300px;
	}
	.error {
		color: crimson;
	}
</style>
