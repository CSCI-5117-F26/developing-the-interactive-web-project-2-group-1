/* API route for specific concerts, e.g. concerts/[id]. Startig with delete here, but also 
would be a good place for update */

import { error, json } from "@sveltejs/kit";
import { ObjectId } from "mongodb";
import { concerts, deleteConcert } from "#lib/server/concerts.js";


export async function DELETE({params, locals}) {
    //auth guard
    if (!locals.user) error(401, 'You need to be logged in');
    //if concert doesn't exist or doesn't belong to user, throw error
    if (!(await deleteConcert(params.id, locals.user.id))) error(404, 'Concert not found');

    //from sveltekit: on success, return empty 204 no content if no browser data needed
    return new Response(null, { status: 204 });
}

type SongInput = { name?: unknown; coverOf?: unknown; tape?: unknown };
type SetInput = { name?: unknown; encore?: unknown; songs?: SongInput[] };

const MAX_SONGS = 200;

// save an edited setlist (songs removed, moved, or added)
export async function PATCH({ params, request, locals }) {
    //auth guard
    if (!locals.user) error(401, 'You need to be logged in');
    if (!ObjectId.isValid(params.id)) error(404, 'Concert not found');

    let body: { sets?: SetInput[] };
    try {
        body = await request.json();
    } catch {
        error(400, 'Expected a JSON body');
    }
    if (!Array.isArray(body.sets)) error(400, 'sets is missing');

    // rebuild every set and song ourselves so only fields we expect get saved
    const sets = [];
    let songCount = 0;
    for (const set of body.sets) {
        if (!set || !Array.isArray(set.songs)) error(400, 'A set is invalid');
        const songs = [];
        for (const song of set.songs) {
            const name = typeof song?.name === 'string' ? song.name.trim().slice(0, 200) : '';
            if (!name) continue; // skip blank songs
            songs.push({
                name: name,
                coverOf: typeof song.coverOf === 'string' ? song.coverOf : null,
                tape: song.tape === true
            });
        }
        if (songs.length === 0) continue; // drop sets that are now empty
        songCount += songs.length;
        sets.push({
            name: typeof set.name === 'string' ? set.name : '',
            encore: typeof set.encore === 'number' ? set.encore : 0,
            songs: songs
        });
    }
    if (songCount > MAX_SONGS) error(400, 'Too many songs');

    // userId in the filter = you can only edit your own concerts
    const result = await concerts.updateOne(
        { _id: new ObjectId(params.id), userId: locals.user.id },
        {
            $set: { 'setlist.sets': sets, 'setlist.songCount': songCount, updatedAt: new Date() },
            $unset: { tmmShareLink: '' } // setlist changed, so Listen makes a fresh playlist
        }
    );
    if (result.matchedCount === 0) error(404, 'Concert not found');

    return json({ songCount: songCount });
}