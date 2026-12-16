// finds pictures of an artist for the share image, and for concerts that don't have any photos.
// you can get a fanart.tv key at https://fanart.tv/get-an-api-key, Deezer doesn't need one
import type { WithId } from 'mongodb';
import { FANART_KEY } from '$app/env/private';
import { concerts, type ConcertDoc } from '#lib/server/concerts.ts';

const HOW_MANY = 3;

// gives back links to the pictures. the mbid is the artist's id on MusicBrainz, setlist.fm gives
// it to us and fanart.tv uses it too
export async function findArtistPhotos(name: string, mbid: string | null): Promise<string[]> {
	const [fanart, deezer] = await Promise.all([fromFanart(mbid), fromDeezer(name)]);
	// fanart.tv puts the most liked ones first
	const [wide, square] = fanart;
	// one of each kind first so they look different. album covers are only there to fill it up
	return [wide[0], square[0], deezer.photo, ...wide.slice(1), ...square.slice(1), ...deezer.covers]
		.filter((url) => url)
		.slice(0, HOW_MANY);
}

// the picture for a concert without any photos. we save the link so it only gets looked up once
export async function getArtistPhoto(concert: WithId<ConcertDoc>): Promise<string | null> {
	if (concert.artistPhoto) return concert.artistPhoto;
	const [photo] = await findArtistPhotos(concert.artist.name, concert.artist.mbid);
	if (!photo) return null;
	// if saving doesn't work we can still show it, it'll just get looked up again next time
	await concerts
		.updateOne({ _id: concert._id }, { $set: { artistPhoto: photo } })
		.catch((error) => console.error("Couldn't save the artist photo", error));
	return photo;
}

// both sites also have a small version of every picture, for the icons in the list
export function smallPhoto(url: string) {
	return url.replace('/fanart/', '/preview/').replace('1000x1000', '250x250');
}

async function fromFanart(mbid: string | null): Promise<string[][]> {
	if (!mbid || !FANART_KEY) return [[], []];
	const artist = await getJson(
		`https://webservice.fanart.tv/v3/music/${encodeURIComponent(mbid)}?api_key=${FANART_KEY}`
	);
	return [artist?.artistbackground, artist?.artistthumb].map((photos: { url: string }[] = []) =>
		photos.map((photo) => photo.url)
	);
}

type DeezerArtist = { id: number; name: string; nb_fan: number; picture_xl: string };
type DeezerAlbum = { cover_xl: string; fans: number };

async function fromDeezer(name: string) {
	const results = await getJson(
		'https://api.deezer.com/search/artist?q=' + encodeURIComponent(name)
	);
	// it also gives back similar artists, so the name has to match. if a few do, use the biggest one
	const [artist] = ((results?.data ?? []) as DeezerArtist[])
		.filter((artist) => artist.name.toLowerCase() === name.trim().toLowerCase())
		.sort((a, b) => b.nb_fan - a.nb_fan);
	if (!artist) return { photo: '', covers: [] };

	const albums = await getJson(`https://api.deezer.com/artist/${artist.id}/albums?limit=50`);
	const covers = ((albums?.data ?? []) as DeezerAlbum[])
		.sort((a, b) => b.fans - a.fans)
		.map((album) => album.cover_xl);
	// artists without a photo get a gray placeholder, and its link is missing the photo's id
	return { photo: artist.picture_xl.includes('/artist//') ? '' : artist.picture_xl, covers };
}

// null if it didn't work, since the share image is fine without artist pictures
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getJson(url: string): Promise<any> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
		return res.ok ? await res.json() : null;
	} catch (error) {
		// only log the site, the whole link has our key in it
		console.error('Artist photo lookup failed', new URL(url).host, (error as Error).message);
		return null;
	}
}
