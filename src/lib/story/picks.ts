// the photos picked on the concert page go to the share page in the link, like ?photos=0,2,5
export const MAX_PHOTOS = 6;

// anyone can type whatever they want in the link, so skip anything that isn't one of the photos
export function readPicks(url: URL, photoCount: number) {
	const picks: number[] = [];
	for (const text of (url.searchParams.get('photos') ?? '').split(',')) {
		const number = Number(text);
		if (!/^\d+$/.test(text) || number >= photoCount || picks.includes(number)) continue;
		if (picks.length < MAX_PHOTOS) picks.push(number);
	}
	return picks;
}

// the part that goes on the end of the link
export function writePicks(picks: number[]): '' | `?${string}` {
	return picks.length > 0 ? `?photos=${picks.join(',')}` : '';
}
