<script lang="ts">
	import { TrashIcon, XIcon } from 'phosphor-svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';

	let {
		open = $bindable(false),
		url,
		title,
		deleting,
		error,
		onDelete
	}: {
		open?: boolean;
		url: string;
		title: string;
		deleting: boolean;
		error: string;
		onDelete: () => void;
	} = $props();
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		showCloseButton={false}
		class="gap-0 border-none bg-black data-[side=bottom]:h-dvh"
	>
		<Sheet.Title class="sr-only">{title}</Sheet.Title>
		<div class="flex items-center justify-between p-4">
			<Sheet.Close
				aria-label="Close"
				class="flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
			>
				<XIcon class="size-5" />
			</Sheet.Close>
			<button
				onclick={onDelete}
				disabled={deleting}
				aria-label={'Delete ' + title.toLowerCase()}
				class="flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-50"
			>
				<TrashIcon class="size-5" />
			</button>
		</div>
		{#if error}
			<p class="px-4 pb-3 text-center text-sm text-destructive">{error}</p>
		{/if}
		<div class="flex min-h-0 flex-1 items-center justify-center px-4 pb-18">
			<img src={url} alt={title} class="max-h-full max-w-full rounded-xl object-contain" />
		</div>
	</Sheet.Content>
</Sheet.Root>
