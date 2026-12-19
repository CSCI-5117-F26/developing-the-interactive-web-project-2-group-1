<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { authClient } from "#lib/auth-client.ts";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";

	const id = $props.id();

	/* my additions -rsa */
	const session = authClient.useSession();
	let email = $state('');
	let password = $state('');
	let error = $state('');

	async function handleSignIn(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const { error: err } = await authClient.signIn.email({ email, password });
		if (err) error = err.message ?? 'Sign in failed';
		else goto(resolve('/concerts'));
	}
</script>

<Card.Root class="mx-auto w-full max-w-sm">
	<Card.Content>
	 {#if error}<FieldError>{error}</FieldError>{/if}
		<form onsubmit={handleSignIn}>
			<FieldGroup>
				<Field>
					<FieldLabel for="email-{id}">Email</FieldLabel>
					<Input id="email-{id}" type="email" placeholder="user@example.com" bind:value={email} required />
				</Field>
				<Field>
					<div class="flex items-center">
						<FieldLabel for="password-{id}">Password</FieldLabel>
					</div>
					<Input id="password-{id}" type="password" bind:value={password} required />
				</Field>
				<Field>
					<Button type="submit" class="w-full">Login</Button>
					<FieldDescription class="text-center">
						Don't have an account? <a href="#final">Sign up</a>
					</FieldDescription>
				</Field>
			</FieldGroup>
		</form>
	</Card.Content>
</Card.Root>
