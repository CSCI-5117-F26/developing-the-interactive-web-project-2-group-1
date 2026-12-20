<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { CompassIcon, PlusIcon, TicketIcon } from 'phosphor-svelte';
	import AddConcertDrawer from '#lib/components/AddConcertDrawer.svelte';
	import ProfileMenu from '#lib/components/ProfileMenu.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let { addDrawerOpen = $bindable(false) }: { addDrawerOpen?: boolean } = $props();

	let onConcerts = $derived(page.url.pathname.startsWith('/concerts'));
	let onDiscover = $derived(page.url.pathname === '/discover');
</script>

<nav class="fixed inset-x-0 top-0 z-10 hidden border-b border-border bg-card md:block">
	<div class="mx-auto flex h-16 max-w-4xl items-center gap-8 px-5">
		<a href={resolve('/concerts')} class="font-display text-2xl">Stubd</a>
		<a
			href={resolve('/concerts')}
			aria-current={onConcerts ? 'page' : undefined}
			class="flex items-center gap-2 text-sm transition-colors {onConcerts
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground hover:text-foreground'}"
		>
			<TicketIcon class="size-5" weight={onConcerts ? 'fill' : 'regular'} />
			Concerts
		</a>
		<a
			href={resolve('/concerts')}
			aria-current={onDiscover ? 'page' : undefined}
			class="flex items-center gap-2 text-sm transition-colors {onDiscover
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground hover:text-foreground'}"
		>
			<CompassIcon class="size-5" weight={onDiscover ? 'fill' : 'regular'} />
			Discover
		</a>
		<div class="ml-auto flex items-center gap-3">
			<Button onclick={() => (addDrawerOpen = true)} size="lg">
				<PlusIcon />
				Add concert
			</Button>
			<ProfileMenu />
		</div>
	</div>
</nav>

<nav class="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card md:hidden">
	<div class="relative mx-auto flex h-20 max-w-md justify-around pt-3">
		<a
			href={resolve('/concerts')}
			aria-current={onConcerts ? 'page' : undefined}
			class="flex w-20 flex-col items-center gap-1 text-xs {onConcerts
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground'}"
		>
			<TicketIcon class="size-6" weight={onConcerts ? 'fill' : 'regular'} />
			Concerts
		</a>

		<button
			onclick={() => (addDrawerOpen = true)}
			aria-label="Add a concert"
			class="absolute -top-6 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground shadow-lg"
		>
			<PlusIcon class="size-7" />
		</button>

		<a
			href={resolve('/concerts')}
			// Temporarily points to /concerts
			aria-current={onDiscover ? 'page' : undefined}
			class="flex w-20 flex-col items-center gap-1 text-xs {onDiscover
				? 'font-semibold text-primary'
				: 'font-medium text-muted-foreground'}"
		>
			<CompassIcon class="size-6" weight={onDiscover ? 'fill' : 'regular'} />
			Discover
		</a>
	</div>
</nav>

<AddConcertDrawer bind:open={addDrawerOpen} />
