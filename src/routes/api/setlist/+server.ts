// look up a show on setlist.fm. two ways to call it:
//   /api/setlist?artist=...&venue=...&city=...&date=YYYY-MM-DD  -> best match + other options
//   /api/setlist?id=...                                          -> one full setlist
import { error, isHttpError, json } from '@sveltejs/kit';
import { findSetlist, getSetlist, SetlistError } from '#lib/server/setlistfm.js';

export async function GET({ url, locals }) {
	// hooks.server.ts already sends logged-out users away, this is just in case
	if (!locals.user) error(401, 'You need to be logged in');

	const p = url.searchParams;
	const id = p.get('id');
	const date = p.get('date');

	try {
		if (id) {
			const setlist = await getSetlist(id);
			if (!setlist) error(404, "Couldn't find that setlist");
			return json(setlist);
		}

		if (!p.get('artist')) error(400, 'Need at least an artist (or an id)');
		if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) error(400, 'Date should look like YYYY-MM-DD');

		const result = await findSetlist({
			artist: p.get('artist'),
			venue: p.get('venue'),
			city: p.get('city'),
			date
		});
		return json(result);
	} catch (e) {
		// error() above throws on purpose, let those through as-is
		if (isHttpError(e)) throw e;
		console.error('setlist lookup failed', e);
		if (e instanceof SetlistError) error(502, e.message);
		error(500, 'Something went wrong looking that up, try again');
	}
}
