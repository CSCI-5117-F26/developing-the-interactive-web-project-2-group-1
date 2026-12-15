/* client side concert ops. Note on CRUD ops: create is kinda split among
 * save-concert.ts and the api/concerts route. Thinking to put the other ops
 * here, starting w/delete. -rsa */
export async function deleteConcert(id: string): Promise<void> {
    const res = await fetch(`api/concerts/${id}`, {method: 'DELETE'});

    if (!res.ok) throw new Error("Sorry, couldn't delete the concert.");
}