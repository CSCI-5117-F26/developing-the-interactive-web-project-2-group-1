import { redirect } from '@sveltejs/kit';
import { discoverConcerts } from '#lib/server/serpapi.ts';
import { favorVistedVenues, getHistory, recommendation, scoreEvents } from '#lib/server/recommend.ts';
export async function load({ locals, url }) {
	if (!locals.user) redirect(303, '/');
	const userId = locals.user.id;
	const city = url.searchParams.get('city')?.trim() || 'Minneapolis, MN';

	// not awaited, so the page opens right away and shows the spinner while it searches
	// the users histroy comes from our concerts monogo
	const discover = Promise.all([discoverConcerts(city), getHistory(userId)])
		.then(([found, history]) => {
			const today = new Date().toISOString().slice(0, 10);
			const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
			// soonest first, ones without a date go last
			const byDate = found.events.toSorted((a, b) =>
				(a.isoDate ?? '9999').localeCompare(b.isoDate ?? '9999')
			);
			const scored = scoreEvents(byDate, history, today);
			return {
				events: favorVistedVenues(scored), // shows at venues theyve been to come first
				// only shows by artists or at venues they've been to, and not ones that already happened
				recommendations: recommendation(
					scored.filter(
						(e) => (e.seenArtist || e.knownVenue) && (!e.isoDate || e.isoDate >= yesterday)
					),
					5
				)
			};
		})

		.catch((err) => {
			console.error('discover search failed', err);
			return null;
		});

	return {
		city, concerts: discover.then((d) => d?.events ?? null), recommendations: discover.then((d) => d?.recommendations ?? [])
	};
}
