import { error, redirect } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { concerts } from '#lib/server/concerts.ts';

export async function load({ locals, params }) {
	if (!locals.user) {
		redirect(303, '/login');
	}

	if (!ObjectId.isValid(params.id)) {
		error(404, 'Concert not found');
	}

	const concert = await concerts.findOne({
		_id: new ObjectId(params.id),
		userId: locals.user.id
	});
	if (!concert) {
		error(404, 'Concert not found');
	}

	return {
		id: concert._id.toString(),
		concert: {
			artist: concert.artist.name,
			venue: concert.venue.name,
			city: concert.venue.city,
			date: concert.date
		}
	};
}
