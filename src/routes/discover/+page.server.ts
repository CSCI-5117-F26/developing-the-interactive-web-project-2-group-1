import { redirect } from '@sveltejs/kit';
import { discoverConcerts, SerpApiError } from '#lib/server/serpapi.ts';


export async function load({ locals, url }) {
	if (!locals.user) redirect(303, '/');
	const city = (url.searchParams.get('city') ?? '').trim();
	if (!city) {
		return { city, events: [], fetchedAt: null, error: null };
	};

	try {
		const { events, fetchedAt } = await discoverConcerts(city);
		return { city, events, fetchedAt: fetchedAt.toISOString(), error: null };
	} catch (err) {
		const msg = err instanceof SerpApiError ? err.message : "Couldnt load events, Try Again!";
		return { city, events: [], fetchedAt: null, error: msg };
	}
}
