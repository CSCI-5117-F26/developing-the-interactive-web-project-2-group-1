<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Compass, Plus, Ticket } from '@lucide/svelte';
	import AddConcertDrawer from '#lib/components/AddConcertDrawer.svelte';

	let { addDrawerOpen = $bindable(false) }: { addDrawerOpen?: boolean } = $props();

	let onConcerts = $derived(page.url.pathname === '/concerts');
	let onDiscover = $derived(page.url.pathname === '/discover');
</script>

<nav class="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card">
	<div class="relative mx-auto flex h-20 max-w-md justify-around pt-3">
		<a
			href={resolve('/concerts')}
			aria-current={onConcerts ? 'page' : undefined}
			class="flex w-20 flex-col items-center gap-1 text-xs {onConcerts
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground'}"
		>
			<Ticket class="size-6" />
			Concerts
		</a>

		<button
			onclick={() => (addDrawerOpen = true)}
			aria-label="Add a concert"
			class="absolute -top-6 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground shadow-lg"
		>
			<Plus class="size-7" />
		</button>

		<a
			href={resolve('/concerts')} // Temporarily points to /concerts
			aria-current={onDiscover ? 'page' : undefined}
			class="flex w-20 flex-col items-center gap-1 text-xs {onDiscover
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground'}"
		>
			<Compass class="size-6" />
			Discover
		</a>
	</div>
</nav>

<AddConcertDrawer bind:open={addDrawerOpen} />
