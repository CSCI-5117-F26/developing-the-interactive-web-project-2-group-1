import { redirect } from '@sveltejs/kit';
import { discoverConcerts } from '#lib/server/serpapi.ts';

export async function load({ locals, url }) {
	if (!locals.user) redirect(303, '/');
	const city = url.searchParams.get('city')?.trim() || 'Minneapolis, MN';

	// not awaited, so the page opens right away and shows the spinner while it searches
	const concerts = discoverConcerts(city)
		// soonest first, ones without a date go last
		.then((found) =>
			found.events.toSorted((a, b) => (a.isoDate ?? '9999').localeCompare(b.isoDate ?? '9999'))
		)
		.catch((err) => {
			console.error('discover search failed', err);
			return null;
		});

	return { city, concerts };
}
