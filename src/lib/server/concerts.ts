import { db } from '#lib/server/db.ts';

export type ConcertPhoto = {
	key: string;
	contentType: string;
	size: number;
	createdAt: Date;
};

// the setlist we saved from setlist.fm. every concert has one, status says which case it is:
//   found            -> on setlist.fm with songs
//   no_songs_yet     -> on setlist.fm but nobody's added the songs yet (sets is [])
//   not_on_setlistfm -> saved without a setlist.fm show (everything null/empty)
export type ConcertSetlist = {
	status: 'found' | 'no_songs_yet' | 'not_on_setlistfm';
	setlistfmId: string | null;
	url: string | null;
	tour: string | null;
	songCount: number;
	sets: {
		name: string;
		encore: number;
		songs: { name: string; coverOf: string | null; tape: boolean }[];
	}[];
};

// the setlist for a concert that isn't on setlist.fm (or hasn't been looked up)
export const noSetlist = (): ConcertSetlist => ({
	status: 'not_on_setlistfm',
	setlistfmId: null,
	url: null,
	tour: null,
	songCount: 0,
	sets: []
});

export type ConcertDoc = {
	userId: string;
	artist: { name: string; mbid: string | null };
	venue: { name: string; city: string; setlistfmId: string | null };
	date: string; // 'YYYY-MM-DD'
	ticketImageKey: string | null; // R2 key of the ticket photo
	photos: ConcertPhoto[];
	setlist: ConcertSetlist;
	tmmShareLink?: string;
	artistPhoto?: string; // link to a picture of the artist, shown if there are no photos
	createdAt: Date;
	updatedAt: Date;
};

export const concerts = db.collection<ConcertDoc>('concerts');

/* server side deleteConcert: we'll want to make sure to delete the concert AND
 * all associated media from db and R2. Returns true on success, and false if concert
 * isn't found or doesn't belong to user */
export async function deleteConcert(id: string, userId: string): Promise<boolean> {
	/* under construction */
	return true;
}