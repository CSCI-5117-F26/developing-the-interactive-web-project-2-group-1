/* From Better Auth documentaiton */
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { client, db } from '#lib/server/db.ts';
import { getRequestEvent } from "$app/server";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { BETTER_AUTH_SECRET, BETTER_AUTH_URL } from '$app/env/private';

/* This represents the Better Auth instance. According to doc, make sure to export the auth instance with the var name `auth` or as a default export. */
export const auth = betterAuth({
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL,
    database: mongodbAdapter(db, { client }),
    /* This field enables use of username/pw creds in our app */
    emailAndPassword: {
        enabled: true
    },
    /* These commented out fields are for if we want to do SSO (Google used here). */
    /* socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string
        } 
    }*/
   plugins: [sveltekitCookies(getRequestEvent)] //must be last. Gives us our session data.
});