<script lang="ts">
	// plain text setlist so we can see saving works. the real concert page replaces this
	let { data } = $props();
</script>

<main class="p-4">
	<h1 class="text-2xl font-bold">{data.artist}</h1>
	<p>{data.date} · {data.venue}, {data.city}</p>

	{#each data.sets as set, i (i)}
		<h2 class="mt-4 font-semibold">{set.name}</h2>
		{#each set.songs as song, j (j)}
			<p>{song.name}</p>
		{/each}
	{:else}
		<p class="mt-4">No setlist saved for this show.</p>
	{/each}
</main>
