// Talks to the setlist.fm API so we can find the setlist for a show.
// You can get an API key at https://www.setlist.fm/settings/api
import { SETLISTFM_API_KEY } from '$app/env/private';

const BASE = 'https://api.setlist.fm/rest/1.0';

// free keys are limited to about 2 requests a second, so space them out a bit
const MIN_INTERVAL_MS = 600;

export class SetlistError extends Error {}

export type Song = {
	name: string;
	cover_of: string | null;
	with: string | null;
	info: string | null;
	tape: boolean; // played from a tape, not live
};

export type SetBlock = {
	name: string;
	encore: number;
	songs: Song[];
};

export type Setlist = {
	setlist_id: string;
	date: string; // YYYY-MM-DD
	artist: string | null;
	artist_mbid: string | null;
	tour: string | null;
	venue: string | null;
	city: string | null;
	state: string | null;
	country: string | null;
	url: string | null;
	has_setlist: boolean;
	song_count: number;
	sets: SetBlock[];
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// when the next request is allowed to go out. this only works within one server
// instance on Vercel, but that's plenty for how much we use it
let nextSlot = 0;

async function waitForTurn() {
	const now = Date.now();
	const wait = nextSlot - now;
	nextSlot = Math.max(now, nextSlot) + MIN_INTERVAL_MS;
	if (wait > 0) await sleep(wait);
}

// GET something from setlist.fm. returns null on a 404, which is how they say "no results"
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function sfmGet(path: string, params: Record<string, unknown> = {}): Promise<any> {
	const url = new URL(BASE + path);
	for (const [k, v] of Object.entries(params)) {
		if (v !== null && v !== undefined && v !== '') url.searchParams.set(k, String(v));
	}

	for (let attempt = 0; attempt < 4; attempt++) {
		await waitForTurn();
		const res = await fetch(url, {
			headers: {
				'x-api-key': SETLISTFM_API_KEY,
				Accept: 'application/json', // otherwise it sends XML
				'Accept-Language': 'en',
				'User-Agent': 'ConcertJournal/0.1'
			},
			signal: AbortSignal.timeout(10_000)
		});

		if (res.status === 404) return null;
		if (res.status === 429) {
			// too many requests, back off a little more each time
			await sleep(1500 * (attempt + 1));
			continue;
		}
		if (res.status === 403) throw new SetlistError('setlist.fm rejected the API key (403)');
		if (!res.ok) throw new SetlistError(`setlist.fm error ${res.status}`);
		return res.json();
	}
	throw new SetlistError('setlist.fm kept rate limiting us, gave up');
}

// setlist.fm writes dates as DD-MM-YYYY, we use YYYY-MM-DD everywhere else
export function isoToSfm(d: string): string {
	const [y, m, day] = d.split('-');
	return `${day}-${m}-${y}`;
}

export function sfmToIso(d: string): string {
	const [day, m, y] = d.split('-');
	return `${y}-${m}-${day}`;
}

// lowercase and strip out stuff that shouldn't stop two names from matching,
// e.g. "The Black Keys" vs "Black Keys", "St. Paul" vs "Saint Paul"
export function norm(s: string | null | undefined): string {
	return (s ?? '')
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/^the\s+/, '')
		.replace(/\b(st\.?|saint)(?=\s|$)/g, 'saint')
		.replace(/[^a-z0-9 ]/g, '')
		.trim();
}

// length of the longest common subsequence, used for the similarity score below
function lcs(a: string, b: string): number {
	let prev = new Array(b.length + 1).fill(0);
	for (let i = 1; i <= a.length; i++) {
		const cur = new Array(b.length + 1).fill(0);
		for (let j = 1; j <= b.length; j++) {
			cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
		}
		prev = cur;
	}
	return prev[b.length];
}

// how similar two names are, from 0 to 1. works about the same as Python's SequenceMatcher
export function sim(a: string | null | undefined, b: string | null | undefined): number {
	const x = norm(a);
	const y = norm(b);
	if (!x || !y) return 0;
	// "First Avenue" vs "First Avenue Mainroom" should count as the same place
	if (x.includes(y) || y.includes(x)) return 1;
	return (2 * lcs(x, y)) / (x.length + y.length);
}

// turn setlist.fm's big nested response into just the parts the journal needs
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parse(s: any): Setlist {
	const venue = s.venue ?? {};
	const city = venue.city ?? {};

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const sets: SetBlock[] = (s.sets?.set ?? []).map((st: any) => {
		const enc = st.encore ?? 0;
		return {
			name: st.name || (enc ? `Encore ${enc}` : 'Main set'),
			encore: enc,
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			songs: (st.song ?? []).map((so: any) => ({
				name: so.name || '(unknown song)',
				cover_of: so.cover?.name ?? null,
				with: so.with?.name ?? null,
				info: so.info ?? null,
				tape: Boolean(so.tape)
			}))
		};
	});

	return {
		setlist_id: s.id,
		date: sfmToIso(s.eventDate),
		artist: s.artist?.name ?? null,
		artist_mbid: s.artist?.mbid ?? null,
		tour: s.tour?.name ?? null,
		venue: venue.name ?? null,
		city: city.name ?? null,
		state: city.stateCode ?? null,
		country: city.country?.code ?? null,
		url: s.url ?? null,
		has_setlist: sets.some((st) => st.songs.length > 0),
		// don't count sets that were only tape (like intro music)
		song_count: sets
			.filter((st) => !st.songs.every((x) => x.tape))
			.reduce((n, st) => n + st.songs.length, 0),
		sets
	};
}

// what we send back to the app after looking for a show
export type FindResult = {
	status: 'matched' | 'ambiguous' | 'not_found' | 'upcoming';
	match: Setlist | null;
	alternatives: Omit<Setlist, 'sets'>[]; // other options to show in a picker
};

type Query = {
	artist?: string | null;
	venue?: string | null;
	city?: string | null;
	date?: string | null; // YYYY-MM-DD
	year?: string | null;
};

// a straight search on setlist.fm, nothing clever
export async function searchSetlists(q: Query): Promise<Setlist[]> {
	const data = await sfmGet('/search/setlists', {
		artistName: q.artist,
		cityName: q.city,
		venueName: q.venue,
		date: q.date ? isoToSfm(q.date) : null,
		year: q.year
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return (data?.setlist ?? []).map((s: any) => parse(s));
}

// points for how close a result is to the ticket. the date counts the most
function score(c: Setlist, q: Query): number {
	let s = 30 * sim(q.artist, c.artist);
	if (q.date && c.date === q.date) s += 50;
	if (q.venue) s += 20 * sim(q.venue, c.venue);
	if (q.city) s += 15 * sim(q.city, c.city);
	return s;
}

// try the exact date first. if that finds nothing, look in the same city/year instead
async function search(q: Query): Promise<Setlist[]> {
	if (q.date) {
		const exact = await searchSetlists({ artist: q.artist, date: q.date });
		if (exact.length > 0) return exact;
	}
	return searchSetlists({ artist: q.artist, city: q.city, year: q.date?.slice(0, 4) });
}

// "El Monstero - A Tribute to Pink Floyd" -> "El Monstero"
function shortName(artist: string): string | null {
	const short = artist.split(/ - | – |: /)[0].trim();
	return short && short !== artist ? short : null;
}

const withoutSets = ({ sets: _sets, ...rest }: Setlist) => rest; // eslint-disable-line @typescript-eslint/no-unused-vars

// the main one: given what we scanned off the ticket, find the show on setlist.fm
export async function findSetlist(q: Query): Promise<FindResult> {
	if (!q.artist) return { status: 'not_found', match: null, alternatives: [] };

	let results = await search(q);
	// nothing? the ticket might have a tour name stuck on the artist, so try without it
	const short = shortName(q.artist);
	if (results.length === 0 && short) results = await search({ ...q, artist: short });

	if (results.length === 0) {
		const today = new Date().toISOString().slice(0, 10);
		const upcoming = !!q.date && q.date >= today;
		return { status: upcoming ? 'upcoming' : 'not_found', match: null, alternatives: [] };
	}

	const ranked = results.sort((a, b) => score(b, q) - score(a, q));
	const [best, ...rest] = ranked;

	// only call it a match if exactly one show is on the ticket date.
	// anything else (no date, two shows that day, etc.) the user picks from the list
	const onThatDay = ranked.filter((c) => c.date === q.date);
	const matched = onThatDay.length === 1 && sim(q.artist, best.artist) > 0.8;

	return {
		status: matched ? 'matched' : 'ambiguous',
		match: best,
		alternatives: rest.slice(0, 5).map(withoutSets)
	};
}

// grab one setlist by its id, for when the user picks one of the alternatives
export async function getSetlist(id: string): Promise<Setlist | null> {
	const data = await sfmGet(`/setlist/${encodeURIComponent(id)}`);
	return data ? parse(data) : null;
}
