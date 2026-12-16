import { error, redirect } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { findArtistPhotos } from '#lib/server/artist-photos.ts';
import { concerts } from '#lib/server/concerts.ts';
import { readPicks } from '#lib/story/picks.ts';
import type { StorySet } from '#lib/story/types.ts';

// the main set doesn't need a heading, and a first encore is just "ENCORE"
function setLabel(set: { name: string; encore: number }) {
	if (set.encore > 1) return 'ENCORE ' + set.encore;
	if (set.encore === 1) return 'ENCORE';
	if (set.name === 'Main set') return '';
	return set.name.toUpperCase();
}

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

	const sets: StorySet[] = [];
	// older test concerts were saved before setlists existed
	for (const set of concert.setlist?.sets ?? []) {
		// tape songs are intro music off a recording, the band didn't play them
		const songs = set.songs.filter((song) => !song.tape).map((song) => song.name);
		if (songs.length > 0) {
			sets.push({ label: setLabel(set), songs: songs });
		}
	}

	return {
		id: concert._id.toString(),
		picked: readPicks(url, concert.photos.length),
		hasPhotos: concert.photos.length > 0,
		// no await, so the page doesn't have to wait for these to show up
		artistPhotos: findArtistPhotos(concert.artist.name, concert.artist.mbid),
		concert: {
			artist: concert.artist.name,
			venue: concert.venue.name,
			city: concert.venue.city,
			date: concert.date,
			sets: sets
		}
	};
}
