// saves the show they picked (or typed in) through /api/concerts. used by /scan and /search
import type { ShowChoice } from '#lib/components/scan/confirm-show.svelte';
import type {
	SaveConcertRequest,
	SaveConcertResponse,
	UploadUrlRequest,
	UploadUrlResponse
} from '#lib/types.ts';

// what R2 will take (same list as ALLOWED_TYPES in r2.ts)
const R2_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const canUploadTicket = (photo: Blob) => R2_TYPES.includes(photo.type);

// put the ticket photo in R2 with Blake's presigned upload and get back its key.
// like uploadPhoto in upload.ts but without attaching it to a concert, since it doesn't exist yet
export async function uploadTicket(photo: Blob): Promise<string> {
	const req: UploadUrlRequest = { contentType: photo.type, size: photo.size };
	const res = await fetch('/api/uploads', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(req)
	});
	if (!res.ok) throw new Error("Couldn't upload your ticket photo, try again");
	const { url, key }: UploadUrlResponse = await res.json();

	const put = await fetch(url, {
		method: 'PUT',
		headers: { 'Content-Type': photo.type },
		body: photo
	});
	if (!put.ok) throw new Error("Couldn't upload your ticket photo, try again");
	return key;
}

export async function saveConcert(
	{ show, details }: ShowChoice,
	ticketImageKey: string | null = null
): Promise<string> {
	const req: SaveConcertRequest = {
		setlistfmId: show?.setlist_id ?? null,
		artist: details.artist,
		date: details.date,
		venue: details.venue,
		city: details.city,
		ticketImageKey
	};

	const res = await fetch('/api/concerts', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(req)
	});
	if (!res.ok) {
		const { message } = await res.json().catch(() => ({ message: '' }));
		throw new Error(message || "Couldn't save that, try again");
	}

	const { id }: SaveConcertResponse = await res.json();
	return id;
}
