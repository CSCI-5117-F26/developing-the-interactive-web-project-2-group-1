/* From Better Auth doc on hooking up Sveltekit */
import { auth } from "#lib/auth.js";
import { svelteKitHandler } from "better-auth/svelte-kit";
import { building } from "$app/env";
import { json, redirect } from '@sveltejs/kit';

// see comments below on protecting multiple endpoints. Add all public endpoints here
const PUBLIC_ROUTES = new Set(['/', '/login', '/login-01', '/signup']);
/* We will exclude Better Auth's own API routes from the auth guard. However, we can't add it to 
PUBLIC_ROUTES above because we're guarding on route ID, which is safer. We'll use the unsafe method
of checking on name only for the API routes. See auth check below. */
const API_AUTH_ROUTE = '/api/auth/';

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

    /* The following was stolen from this doc on protecting multiple endpoints
     * with auth. The code redirects user to login if they request a non-public route:
     * https://svelte.dev/docs/kit/auth#Integration-points-Protecting-multiple-routes. I had
     * to also add another check for API_AUTH_ROUTE since without it the auth system 
     * broke. */
    if (!event.locals.user && !PUBLIC_ROUTES.has(event.route.id ?? '') && !event.url.pathname.startsWith(API_AUTH_ROUTE)) {
        if (event.url.pathname.startsWith('/api/')) {
            return json({ message: 'Not logged in' }, { status: 401 });
        }
        redirect(303, '/login');
    }

    return svelteKitHandler({ event, resolve, auth, building });
}

export function handleError({ error, event }) {
    console.error(`500 on ${event.request.method} ${event.url.pathname}`, error);
}