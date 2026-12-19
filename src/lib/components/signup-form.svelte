<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { FieldGroup, Field, FieldLabel, FieldError } from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { authClient } from "#lib/auth-client.ts";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";

	const id = $props.id();

	let name = $state('');
	let email = $state('');
	let password = $state('');
    let confirmPassword = $state(''); 
	let error = $state('');

	async function handleSignUp(e: SubmitEvent) {
		e.preventDefault();
		error = '';
        
        if (password !== confirmPassword) {
            error = 'Passwords do not match. Try again.';
            return;
        }

		const { error: err } = await authClient.signUp.email({ name, email, password });
		if (err) error = err.message ?? 'Sign up failed';
		else goto(resolve('/concerts'));
	}
</script>

<Card.Root class="mx-auto w-full max-w-sm">
	<Card.Content>
	 {#if error}<FieldError>{error}</FieldError>{/if}
		<form onsubmit={handleSignUp}>
			<FieldGroup>
				<Field>
					<FieldLabel for="name-{id}">Name</FieldLabel>
					<Input id="name-{id}" type="text" placeholder="John Doe" bind:value={name} required />
				</Field>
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
					<div class="flex items-center">
						<FieldLabel for="confirm-password-{id}">Confirm Password</FieldLabel>
					</div>
					<Input id="confirm-password-{id}" type="password" bind:value={confirmPassword} required />
				</Field>
				<Field>
					<Button type="submit" class="w-full">Sign Up</Button>
				</Field>
			</FieldGroup>
		</form>
	</Card.Content>
</Card.Root>
