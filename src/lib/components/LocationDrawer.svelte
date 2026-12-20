<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CheckIcon, MagnifyingGlassIcon } from 'phosphor-svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';

	let { open = $bindable(false), city }: { open: boolean; city: string } = $props();

	let search = $state('');

	const cities = ['Minneapolis, MN', 'St. Paul, MN', 'Duluth, MN', 'Rochester, MN'];

	function pickCity(newCity: string) {
		open = false;
		search = '';
		goto(resolve(`/discover?city=${encodeURIComponent(newCity)}`));
	}
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		showCloseButton={false}
		class="mx-auto max-w-md rounded-t-3xl border-none bg-card px-5 pt-3 pb-8 md:translate-y-1/2 md:rounded-3xl md:pb-5 md:data-[side=bottom]:bottom-1/2"
	>
		<div class="mx-auto h-1.5 w-10 rounded-full bg-muted-foreground/40 md:hidden"></div>

		<Sheet.Title class="mt-2 text-center text-2xl font-bold">Choose a location</Sheet.Title>

		<form
			class="relative"
			onsubmit={(e) => {
				e.preventDefault();
				if (search.trim()) pickCity(search.trim());
			}}
		>
			<MagnifyingGlassIcon
				class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
			/>
			<Input
				type="search"
				bind:value={search}
				placeholder="Search for a city"
				aria-label="Search for a city"
				class="h-11 pl-10"
			/>
		</form>

		<div class="flex flex-col">
			{#each cities as option (option)}
				<button
					onclick={() => pickCity(option)}
					class="flex items-center justify-between border-b border-border py-3 text-left last:border-none"
				>
					{option}
					{#if option === city}
						<CheckIcon class="size-5 text-primary" />
					{/if}
				</button>
			{/each}
		</div>

		<Button variant="outline" size="lg" class="w-full rounded-full" onclick={() => (open = false)}>
			Cancel
		</Button>
	</Sheet.Content>
</Sheet.Root>
