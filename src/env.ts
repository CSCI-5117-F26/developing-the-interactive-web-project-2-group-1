import { defineEnvVars } from '@sveltejs/kit/env';

const required = (value: string | undefined) => {
	if (!value) throw new Error('is required (set it in .env)');
	return value;
};

export const variables = defineEnvVars({
	MONGODB_URI: { schema: required },

	R2_ACCOUNT_ID: { schema: required },
	R2_ACCESS_KEY_ID: { schema: required },
	R2_SECRET_ACCESS_KEY: { schema: required },
	R2_BUCKET: { schema: required },

	PUBLIC_R2_URL: { public: true, schema: required },

	BETTER_AUTH_SECRET: { schema: required },
	BETTER_AUTH_URL: { schema: required },

	GEMINI_API_KEY: { schema: required }, // ticket scanning (Google AI Studio)
	SETLISTFM_API_KEY: { schema: required }, // setlist lookup (api.setlist.fm)
	SERPAPI_API_KEY: { schema: (value: string | undefined) => value ?? '' }, // optional: Discover can't look up concerts without it (https://serpapi.com/)
	FANART_KEY: { schema: (value: string | undefined) => value ?? '' }, // optional: artist pictures only come from Deezer without it
	TMM_API_KEY: { schema: (value: string | undefined) => value ?? '' } // optional: Listen falls back to the website without it
});
