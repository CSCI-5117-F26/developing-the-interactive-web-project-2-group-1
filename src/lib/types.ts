export type UploadUrlRequest = { contentType: string; size: number };
export type UploadUrlResponse = { url: string; key: string };
export type SavePhotoRequest = { concertId: string; key: string };

// saving a concert from the scan / search flow. setlistfmId is the show they picked,
// or null for "save it anyway" (then artist, date, venue and city all have to be filled in)
export type SaveConcertRequest = {
	setlistfmId: string | null;
	artist: string;
	date: string; // YYYY-MM-DD
	venue: string;
	city: string;
	ticketImageKey?: string | null; // R2 key from /api/uploads, scans only
};
export type SaveConcertResponse = { id: string };

export type ConcertSummary = {
	id: string;
	artist: string;
	venue: string;
	city: string;
	date: string;
	// a promise if we're still looking for a picture of the artist
	photoUrl: string | null | Promise<string | null>;
};
