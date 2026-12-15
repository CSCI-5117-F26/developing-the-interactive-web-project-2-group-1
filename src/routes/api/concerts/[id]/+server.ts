/* API route for specific concerts, e.g. concerts/[id]. Startig with delete here, but also 
would be a good place for update */

import { error } from "@sveltejs/kit";
import { deleteConcert } from "#lib/server/concerts.js";

export async function DELETE({params, locals}) {
    //auth guard
    if (!locals.user) error(401, 'You need to be logged in');
    //if concert doesn't exist or doesn't belong to user, throw error
    if (!(await deleteConcert(params.id, locals.user.id))) error(404, 'Concert not found');

    //from sveltekit: on success, return empty 204 no content if no browser data needed
    return new Response(null, { status: 204 });
}