/* From Svelte doc on creating env vars */
import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
    MONGODB_URI: {}, //empty set means this is private
    GEMINI_API_KEY: {}, // ticket scanning (Google AI Studio)
    SETLISTFM_API_KEY: {} // setlist lookup (api.setlist.fm)
})
