import { redirect } from '@sveltejs/kit';
import { discoverConcerts } from '#lib/server/serpapi.ts';

export async function load({ locals, url }) {
	if (!locals.user) redirect(303, '/');
	const city = url.searchParams.get('city')?.trim() || 'Minneapolis, MN';

	// not awaited, so the page opens right away and shows the spinner while it searches
	const concerts = discoverConcerts(city)
		.then((found) => found.events)
		.catch((err) => {
			console.error('discover search failed', err);
			return null;
		});

	return { city, concerts };
}
