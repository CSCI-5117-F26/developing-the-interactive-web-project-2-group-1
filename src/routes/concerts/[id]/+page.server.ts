// just enough to show the saved setlist, the real concert page replaces this
import { error } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { concerts } from '#lib/server/concerts.ts';

export async function load({ locals, params }) {
	if (!locals.user || !ObjectId.isValid(params.id)) error(404, 'Concert not found');

	const concert = await concerts.findOne({ _id: new ObjectId(params.id), userId: locals.user.id });
	if (!concert) error(404, 'Concert not found');

	return {
		artist: concert.artist.name,
		date: concert.date,
		venue: concert.venue.name,
		city: concert.venue.city,
		// older test concerts were saved before setlists existed
		sets: concert.setlist?.sets ?? []
	};
}
