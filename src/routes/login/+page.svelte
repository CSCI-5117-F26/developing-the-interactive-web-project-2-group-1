<script lang="ts">
	import { authClient } from '#lib/auth-client.ts';
	const session = authClient.useSession();

	let email = $state('');
	let password = $state('');
	let error = $state('');

	async function handleSignIn(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const { error: err } = await authClient.signIn.email({ email, password });
		if (err) error = err.message ?? 'Sign in failed';
	}
</script>

{#if $session.data}
    <div>
	    <p>{$session.data.user.email}</p>
	    <button onclick={async () => { await authClient.signOut(); }}>Sign Out</button>
    </div>
{:else}
<form onsubmit={handleSignIn}>
    <div>
		{#if error}<p>{error}</p>{/if}
	</div>
	<div>
		<input bind:value={email} type="email" placeholder="Email" required />
	</div>
	<div>
		<input bind:value={password} type="password" placeholder="Password" required />
	</div>
	<div>
		<button>Sign In</button>
	</div>
</form>
{/if}