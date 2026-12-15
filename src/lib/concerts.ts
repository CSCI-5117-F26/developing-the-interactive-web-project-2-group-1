/* client side concert ops. Note on CRUD ops: create is kinda split among
 * save-concert.ts and the api/concerts route. Thinking to put the other ops
 * here, starting w/delete. -rsa */
export async function deleteConcert(id: string): Promise<void> {
    const res = await fetch(`api/concerts/${id}`, {method: 'DELETE'});

    if (!res.ok) throw new Error("Sorry, couldn't delete the concert.");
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