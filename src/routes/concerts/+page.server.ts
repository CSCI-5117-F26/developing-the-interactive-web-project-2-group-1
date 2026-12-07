import { redirect } from '@sveltejs/kit';
import { PUBLIC_R2_URL } from '$app/env/public';
import { concerts } from '#lib/server/concerts.ts';
import type { ConcertSummary } from '#lib/types.ts';

export async function load({ locals }) {
	if (!locals.user) {
		redirect(303, '/login');
	}

	const docs = await concerts.find({ userId: locals.user.id }).sort({ date: -1 }).toArray();

	const list: ConcertSummary[] = [];
	for (const doc of docs) {
		let photoUrl = null;
		if (doc.photos.length > 0) {
			photoUrl = PUBLIC_R2_URL + '/' + doc.photos[0].key;
		}

		list.push({
			id: doc._id.toString(),
			artist: doc.artist.name,
			venue: doc.venue.name,
			city: doc.venue.city,
			date: doc.date,
			photoUrl: photoUrl
		});
	}

	return { concerts: list };
}
