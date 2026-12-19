<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SignOutIcon, UserIcon } from 'phosphor-svelte';
	import { authClient } from '#lib/auth-client.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';

	async function logOut() {
		await authClient.signOut();
		goto(resolve('/'));
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label="Menu"
		class="flex size-11 items-center justify-center rounded-full bg-card text-muted-foreground md:size-10 md:bg-muted md:hover:text-foreground"
	>
		<UserIcon class="size-5" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		<DropdownMenu.Item onSelect={logOut}>
			<SignOutIcon />
			Log out
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
