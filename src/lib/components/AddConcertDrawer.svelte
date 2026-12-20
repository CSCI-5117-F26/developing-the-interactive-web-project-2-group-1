<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CameraIcon, CaretRightIcon, MagnifyingGlassIcon } from 'phosphor-svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let { open = $bindable(false) }: { open: boolean } = $props();

	function scanTicket() {
		open = false;
		goto(resolve('/scan'));
	}

	function searchForShow() {
		open = false;
		goto(resolve('/search'));
	}
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		showCloseButton={false}
		class="mx-auto max-w-md rounded-t-3xl border-none bg-card px-5 pt-3 pb-8 md:translate-y-1/2 md:rounded-3xl md:pb-5 md:data-[side=bottom]:bottom-1/2"
	>
		<div class="mx-auto h-1.5 w-10 rounded-full bg-muted-foreground/40 md:hidden"></div>

		<Sheet.Title class="mt-2 text-center text-2xl font-bold">Add a concert</Sheet.Title>

		<div class="flex flex-col gap-3">
			<button
				onclick={scanTicket}
				class="flex items-center gap-4 rounded-2xl bg-muted p-4 text-left"
			>
				<div
					class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
				>
					<CameraIcon class="size-5" />
				</div>
				<div class="flex-1">
					<p class="font-semibold">Scan a ticket</p>
					<p class="text-sm text-muted-foreground">
						Photo of a paper stub or a screenshot of a mobile ticket
					</p>
				</div>
				<CaretRightIcon class="size-5 shrink-0 text-muted-foreground" />
			</button>

			<button
				onclick={searchForShow}
				class="flex items-center gap-4 rounded-2xl bg-muted p-4 text-left"
			>
				<div
					class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
				>
					<MagnifyingGlassIcon class="size-5" />
				</div>
				<div class="flex-1">
					<p class="font-semibold">Search for a concert</p>
					<p class="text-sm text-muted-foreground">Find it by artist and date</p>
				</div>
				<CaretRightIcon class="size-5 shrink-0 text-muted-foreground" />
			</button>
		</div>

		<Button
			variant="outline"
			size="lg"
			class="mt-2 w-full rounded-full"
			onclick={() => (open = false)}
		>
			Cancel
		</Button>
	</Sheet.Content>
</Sheet.Root>
