<script lang="ts">
	import { PUBLIC_R2_URL } from '$app/env/public';
	import { uploadPhoto } from '#lib/upload.ts';

	type Result = { id: string; name: string; originalKB: number; uploadedKB: number; url: string };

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
				const { id, key, blob } = await uploadPhoto(file);
				results.push({
					id,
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
	}
</script>

<h1>R2 upload test</h1>

<input type="file" accept="image/*" multiple onchange={onChange} disabled={!!status} />

{#if status}<p>{status}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<ul>
	{#each results as r (r.id)}
		<li>
			<p>{r.name}: {r.originalKB} KB → {r.uploadedKB} KB (photo {r.id})</p>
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
