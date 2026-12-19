/* client side concert ops. Note on CRUD ops: create is kinda split among
 * save-concert.ts and the api/concerts route. Thinking to put the other ops
 * here, starting w/delete. -rsa */
export async function deleteConcert(id: string): Promise<void> {
    const res = await fetch(`/api/concerts/${id}`, {method: 'DELETE'});

    if (!res.ok) throw new Error("Sorry, couldn't delete the concert.");
}

export async function deletePhoto(concertId: string, key: string): Promise<void> {
	const res = await fetch('/api/photos', {
		method: 'DELETE',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ concertId: concertId, key: key })
	});
	if (!res.ok) throw new Error("Sorry, couldn't delete the photo.");
}

export async function deleteTicket(concertId: string): Promise<void> {
	const res = await fetch(`/api/concerts/${concertId}/ticket`, { method: 'DELETE' });
	if (!res.ok) throw new Error("Sorry, couldn't delete the ticket.");
}

// ask our server for a Tune My Music link for this concert's setlist.
// returns null if there's no API key set up (the page falls back to the website)
export async function getListenLink(id: string): Promise<string | null> {
	const res = await fetch(`/api/concerts/${id}/listen`, { method: 'POST' });
	if (!res.ok) {
		const body = await res.json().catch(() => null);
		throw new Error(body?.message ?? 'Something went wrong');
	}
	const { shareLink } = await res.json();
	return shareLink;
}

// the shape of a set as the edit screen works with it
export type EditableSet = {
	name: string;
	encore: number;
	songs: { name: string; coverOf?: string | null; tape?: boolean }[];
};

// save the edited setlist (removed, moved, or added songs)
export async function updateSetlist(id: string, sets: EditableSet[]): Promise<void> {
	const res = await fetch(`/api/concerts/${id}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ sets: sets })
	});
	if (!res.ok) {
		const body = await res.json().catch(() => null);
		throw new Error(body?.message ?? "Couldn't save your changes, try again");
	}
}