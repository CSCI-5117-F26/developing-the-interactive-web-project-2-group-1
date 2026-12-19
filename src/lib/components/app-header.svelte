<script lang="ts">
	// shared header for the inner pages: back arrow on the left, title in the middle.
	// anyone can use this on their page so the app looks the same everywhere
	import type { Snippet } from 'svelte';
	import { CaretLeftIcon } from 'phosphor-svelte';

	let {
		title,
		backHref,
		onback,
		right
	}: {
		title: string;
		backHref?: string; // where the back arrow goes
		onback?: () => void; // or run this instead (e.g. to go back a step inside a page)
		right?: Snippet; // optional button(s) on the right side
	} = $props();
</script>

<header class="relative flex h-14 items-center justify-center px-12">
	{#if onback}
		<button
			onclick={onback}
			aria-label="Back"
			class="absolute left-0 flex size-11 items-center justify-center rounded-full text-foreground hover:bg-muted"
		>
			<CaretLeftIcon class="size-6" />
		</button>
	{:else if backHref}
		<!-- pages pass backHref in already run through resolve(), lint just can't tell -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			href={backHref}
			aria-label="Back"
			class="absolute left-0 flex size-11 items-center justify-center rounded-full text-foreground hover:bg-muted"
		>
			<CaretLeftIcon class="size-6" />
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/if}

	<h1 class="truncate text-lg font-semibold">{title}</h1>

	{#if right}
		<div class="absolute right-0 flex items-center">{@render right()}</div>
	{/if}
</header>
