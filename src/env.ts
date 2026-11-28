/* From Svelte doc on creating env vars */
import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
    MONGODB_URI: {} //empty set means this is private
})