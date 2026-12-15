import { error, json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { TMM_API_KEY } from '$app/env/private';
import { concerts } from '#lib/server/concerts.ts';
import { formatConcertDate } from '#lib/dates.ts';

const TMM_URL = 'https://api.tunemymusic.com/v2/api/share-music';

export async function POST({ params, locals }) {
	//auth guard
	if (!locals.user) error(401, 'You need to be logged in');
	if (!ObjectId.isValid(params.id)) error(404, 'Concert not found');

	//userId in the query so you can only do this for your own concerts
	const concert = await concerts.findOne({
		_id: new ObjectId(params.id),
		userId: locals.user.id
	});
	if (!concert) error(404, 'Concert not found');

	//already made a link for this show? reuse it
	if (concert.tmmShareLink) return json({ shareLink: concert.tmmShareLink });

	//every song from every set (main set + encores), skipping repeats.
	//tape = played over the speakers, not by the band, so leave those out.
	//covers get the original artist so streaming services can actually find them
	const seen = new Set<string>();
	const tracks: { name: string; artist: string }[] = [];
	for (const set of concert.setlist?.sets ?? []) {
		for (const song of set.songs) {
			if (song.tape) continue;
			const artist = song.coverOf || concert.artist.name;
			const key = (song.name + '|' + artist).trim().toLowerCase();
			if (!song.name.trim() || seen.has(key)) continue;
			seen.add(key);
			tracks.push({ name: song.name, artist: artist });
		}
	}
	if (tracks.length === 0) error(400, 'This concert has no setlist yet');

	//no Premium key set up: the page falls back to the plain website
	if (!TMM_API_KEY) return json({ shareLink: null });

	const res = await fetch(TMM_URL, {
		method: 'POST',
		headers: {
			Authorization: 'Bearer ' + TMM_API_KEY,
			'content-type': 'application/json'
		},
		body: JSON.stringify({
			playlists: [
				{
					playlist_name:
						concert.artist.name +
						' @ ' +
						concert.venue.name +
						' (' +
						formatConcertDate(concert.date) +
						')',
					tracks: tracks
				}
			]
		})
	});

	const body = await res.json().catch(() => null);
	if (!res.ok || !body?.data?.shareLink) {
		console.error('Tune My Music error', res.status, body);
		error(502, "Couldn't make a playlist link right now, try again");
	}

	const shareLink: string = body.data.shareLink;
	await concerts.updateOne(
		{ _id: concert._id },
		{ $set: { tmmShareLink: shareLink, updatedAt: new Date() } }
	);

	return json({ shareLink: shareLink });
}