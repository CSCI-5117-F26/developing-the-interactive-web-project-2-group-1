// saves the show they picked (or typed in) through /api/concerts. used by /scan and /search
import type { ShowChoice } from '#lib/components/scan/confirm-show.svelte';
import type { SaveConcertRequest, SaveConcertResponse } from '#lib/types.ts';

export async function saveConcert({ show, details }: ShowChoice): Promise<string> {
	const req: SaveConcertRequest = {
		setlistfmId: show?.setlist_id ?? null,
		artist: details.artist,
		date: details.date,
		venue: details.venue,
		city: details.city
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
