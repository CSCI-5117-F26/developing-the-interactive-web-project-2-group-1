// save a concert from the scan / search flow.
// if they picked a show we look it up on setlist.fm again here instead of trusting
// what the browser sent, then save the songs along with it (and the ticket photo for scans)
import { error, isHttpError, json } from '@sveltejs/kit';
import { concerts, noSetlist, type ConcertDoc, type ConcertSetlist } from '#lib/server/concerts.ts';
import { getSetlist, SetlistError } from '#lib/server/setlistfm.ts';
import { ALLOWED_TYPES, MAX_BYTES, getObjectInfo, photoKeyPrefix } from '#lib/server/r2.ts';
import type { SaveConcertRequest, SaveConcertResponse } from '#lib/types.ts';

const isDate = (d: unknown): d is string =>
	typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export async function POST({ request, locals }) {
	if (!locals.user) error(401, 'You need to be logged in');
	const userId = locals.user.id;

	let body: Partial<SaveConcertRequest>;
	try {
		body = await request.json();
	} catch {
		error(400, 'Expected a JSON body');
	}

	let artist = text(body.artist);
	let date = body.date;
	let venue = text(body.venue);
	let city = text(body.city);
	let mbid: string | null = null;
	let setlist: ConcertSetlist = noSetlist();

	try {
		if (body.setlistfmId) {
			if (typeof body.setlistfmId !== 'string') error(400, 'setlistfmId is invalid');

			// already saved this show? hand back the one we have so double taps don't make two
			const existing = await concerts.findOne({
				userId,
				'setlist.setlistfmId': body.setlistfmId
			});
			if (existing) return json({ id: existing._id.toString() } satisfies SaveConcertResponse);

			const show = await getSetlist(body.setlistfmId);
			if (!show) error(404, "Couldn't find that concert on setlist.fm anymore");

			// setlist.fm's info wins, but fall back to what they typed if it's missing something
			artist = show.artist ?? artist;
			date = show.date;
			venue = show.venue ?? venue;
			city = show.city ?? city;
			mbid = show.artist_mbid;
			setlist = {
				status: show.has_setlist ? 'found' : 'no_songs_yet',
				setlistfmId: show.setlist_id,
				url: show.url,
				tour: show.tour,
				songCount: show.song_count,
				sets: show.sets.map((s) => ({
					name: s.name,
					encore: s.encore,
					songs: s.songs.map((song) => ({
						name: song.name,
						coverOf: song.cover_of,
						tape: song.tape
					}))
				}))
			};
		}
	} catch (e) {
		if (isHttpError(e)) throw e;
		console.error('setlist lookup while saving failed', e);
		if (e instanceof SetlistError) error(502, e.message);
		error(500, "Couldn't save that, try again");
	}

	// every concert needs all four, the page asks for them so this shouldn't happen
	if (!artist) error(400, 'Artist is missing');
	if (!isDate(date)) error(400, 'Date is missing or not YYYY-MM-DD');
	if (!venue) error(400, 'Venue is missing');
	if (!city) error(400, 'City is missing');

	// the ticket photo, if they scanned one. same checks as /api/photos:
	// it has to be in this user's folder and actually be in R2
	let ticketImageKey: string | null = null;
	if (body.ticketImageKey) {
		const key = body.ticketImageKey;
		if (typeof key !== 'string' || !key.startsWith(photoKeyPrefix(userId))) {
			error(403, 'Not your upload');
		}
		const info = await getObjectInfo(key);
		if (!info) error(400, "Your ticket photo didn't finish uploading, try again");
		if (!(ALLOWED_TYPES as readonly string[]).includes(info.contentType) || info.size > MAX_BYTES) {
			error(400, 'Ticket photo is not an allowed image');
		}
		ticketImageKey = key;
	}

	const now = new Date();
	const doc: ConcertDoc = {
		userId,
		artist: { name: artist, mbid },
		venue: { name: venue, city, setlistfmId: null },
		date,
		ticketImageKey,
		photos: [],
		setlist,
		createdAt: now,
		updatedAt: now
	};

	const { insertedId } = await concerts.insertOne(doc);
	return json({ id: insertedId.toString() } satisfies SaveConcertResponse, { status: 201 });
}
