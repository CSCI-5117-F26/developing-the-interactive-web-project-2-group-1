import { error, redirect } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { PUBLIC_R2_URL } from '$app/env/public';
import { getArtistPhoto } from '#lib/server/artist-photos.ts';
import { concerts } from '#lib/server/concerts.ts';
import { readPicks } from '#lib/story/picks.ts';

export async function load({ locals, params, url }) {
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

	const photoUrls: string[] = [];
	const photoKeys: string[] = [];
	for (const photo of concert.photos) {
		photoUrls.push(PUBLIC_R2_URL + '/' + photo.key);
		photoKeys.push(photo.key);
	}

	let ticketUrl = null;
	if (concert.ticketImageKey) {
		ticketUrl = PUBLIC_R2_URL + '/' + concert.ticketImageKey;
	}

	const timesSeen = await concerts.countDocuments({
		userId: locals.user.id,
		'artist.name': concert.artist.name,
		date: { $lte: concert.date }
	});

	return {
		// the share page sends these back so you don't have to pick again
		picked: readPicks(url, concert.photos.length),
		// goes at the top if they don't have any photos. no await, so the page doesn't wait for it
		artistPhoto: concert.photos.length === 0 ? getArtistPhoto(concert) : null,
		concert: {
			id: concert._id.toString(),
			artist: concert.artist.name,
			venue: concert.venue.name,
			city: concert.venue.city,
			date: concert.date,
			photoUrls: photoUrls,
			photoKeys: photoKeys,
			ticketUrl: ticketUrl,
			timesSeen: timesSeen,
			// older test concerts were saved before setlists existed
			sets: concert.setlist?.sets ?? [],
			setlistUrl: concert.setlist?.url ?? null
		}
	};
}
