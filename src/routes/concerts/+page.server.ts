import { redirect } from '@sveltejs/kit';
import { PUBLIC_R2_URL } from '$app/env/public';
import { getArtistPhoto, smallPhoto } from '#lib/server/artist-photos.ts';
import { concerts } from '#lib/server/concerts.ts';
import type { ConcertSummary } from '#lib/types.ts';

export async function load({ locals }) {
	if (!locals.user) {
		redirect(303, '/');
	}

	const docs = await concerts.find({ userId: locals.user.id }).sort({ date: -1 }).toArray();

	const list: ConcertSummary[] = [];
	for (const doc of docs) {
		let photoUrl: ConcertSummary['photoUrl'];
		if (doc.photos.length > 0) {
			photoUrl = PUBLIC_R2_URL + '/' + doc.photos[0].key;
		} else if (doc.artistPhoto) {
			photoUrl = smallPhoto(doc.artistPhoto);
		} else {
			// no await, so the list doesn't wait for these. they show up as they're found
			photoUrl = getArtistPhoto(doc).then((url) => url && smallPhoto(url));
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
