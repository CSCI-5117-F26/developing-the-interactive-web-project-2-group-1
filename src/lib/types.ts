export type UploadUrlRequest = { contentType: string; size: number };
export type UploadUrlResponse = { url: string; key: string };
export type SavePhotoRequest = { concertId: string; key: string };

export type ConcertSummary = {
	id: string;
	artist: string;
	venue: string;
	city: string;
	date: string;
	photoUrl: string | null;
};
