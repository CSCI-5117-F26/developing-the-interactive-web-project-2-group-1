/* From Better Auth doc on hooking up Sveltekit */
import { auth } from "#lib/auth.js";
import { svelteKitHandler } from "better-auth/svelte-kit";
import { building } from "$app/env";

/* This code creates a handler for auth API requests. It should handle requests for the path 
`/api/auth/*` It is designed for Better Auth requests to Sveltekit. */
export async function handle({ event, resolve }) {
    // Fetch the current session from Better Auth
    const session = await auth.api.getSession({
        headers: event.request.headers,
    });

    // Make session and user available on server
    if (session) {
        event.locals.session = session.session;
        event.locals.user = session.user;
    }

    return svelteKitHandler({ event, resolve, auth, building });
}