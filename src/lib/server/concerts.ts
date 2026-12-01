import { db } from '#lib/server/db.ts';

export type ConcertPhoto = {
	key: string;
	contentType: string;
	size: number;
	createdAt: Date;
};

export type ConcertDoc = {
	userId: string;
	artist: { name: string; mbid: string | null };
	venue: { name: string; city: string; setlistfmId: string | null };
	date: string; // 'YYYY-MM-DD'
	ticketImageKey: string | null; // R2 key of the ticket photo
	photos: ConcertPhoto[];
	createdAt: Date;
	updatedAt: Date;
};

export const concerts = db.collection<ConcertDoc>('concerts');
