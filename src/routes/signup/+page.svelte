<script lang="ts">
	import { authClient } from '#lib/auth-client.ts';
	const session = authClient.useSession();

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state('');

	async function handleSignUp(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const { error: err } = await authClient.signUp.email({ name, email, password });
		if (err) error = err.message ?? 'Sign up failed';
	}
</script>

{#if $session.data}
    <div>
	    <p>{$session.data.user.email}</p>
	    <button onclick={async () => { await authClient.signOut(); }}>Sign Out</button>
    </div>
{:else}
<form onsubmit={handleSignUp}>
    <div>
		{#if error}<p>{error}</p>{/if}
	</div>
	<div>
		<input bind:value={name} type="text" placeholder="name" required />
	</div>
	<div>
		<input bind:value={email} type="email" placeholder="Email" required />
	</div>
	<div>
		<input bind:value={password} type="password" placeholder="Password" required />
	</div>
	<div>
		<button>Sign up</button>
	</div>
</form>
{/if}