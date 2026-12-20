import { concerts } from '#lib/server/concerts.ts'
import { norm, sim } from '#lib/server/setlistfm.ts';

// arbitraty weights for recommendation formula
const Artist_Weight = 10;
const Venue_Weight = 4;
const Comingsoon_Weight = 2;
const Limit_Count = 3; // capping repeated visits since one user can go to one band alot 

// get history of artists and venues visited by user 
export async function getHistory(userId) {
    const docs = await concerts.find({ userId }, { projection: { 'artist.name': 1, 'venue.name': 1 } }).toArray();
    const history = {
        artists: new Map(),
        venues: new Map(),
        artistNames: new Map(),
        venueNames: new Map()
    };
    for (const doc of docs) {
        const a = norm(doc.artist?.name);
        const v = norm(doc.venue?.name);
        if (a) {
            history.artists.set(a, (history.artists.get(a) ?? 0) + 1);
            history.artistNames.set(a, doc.artist.name);
        }
        if (v) {
            history.venues.set(v, (history.venues.get(v) ?? 0) + 1);
            history.venueNames.set(v, doc.venue.name);
        }
    }
    return history;
}

// fuzzy match names of venues, setlist and serpapi have different names for same venue
function findVenue(venue, history) {
    if (!venue) return null;
    let best = null;
    let bestSim = 0.85;
    for (const known of history.venues.keys()) {
        const s = sim(venue, known);
        if (s >= bestSim) {
            best = known;
            bestSim = s;
        }
    }
    return best;
}
// find an artists a user has seen from the title, picks most seen if several match
function findArtist(title, history) {
    const t = ` ${norm(title)} `;
    let best = null;
    for (const [artist, count] of history.artists) {
        if (artist.length < 3) continue;
        if (t.includes(` ${artist} `) && (!best || count > history.artists.get(best))) best = artist;
    }
    return best;
}

// a weight for how soon, sooner is closer to 1 more than 30 days away is 0, we can change 30 to a different number maybe 2 months away??
function howsoon(isoDate, today) {
    if (!isoDate) return 0;
    const days = (Date.parse(isoDate) - Date.parse(today)) / 86_400_000;
    return Math.max(0, 1 - days / 30);
}
// main score logic after we get history
export function scoreEvents(events, history, today) {
    return events.map((e) => {
        const artist = findArtist(e.title, history);
        const venue = findVenue(e.venue, history);
        const artistCount = artist ? Math.min(history.artists.get(artist)!, Limit_Count) : 0;
        const venueCount = venue ? Math.min(history.venues.get(venue)!, Limit_Count) : 0;
        return {
            ...e,
            score: Artist_Weight * artistCount + Venue_Weight * venueCount + Comingsoon_Weight * howsoon(e.isoDate, today),
            seenArtist: artist ? history.artistNames.get(artist)! : null,
            knownVenue: venue ? history.venueNames.get(venue)! : null
        };
    });
}
// sorting recommendation
export function recommendation(scored, n) {
    return [...scored].sort((a, b) => b.score - a.score).slice(0, n);
}
// for full list of events to sort visited venues at top of events shown
export function favorVistedVenues(scored) {
    return [...scored].sort((a, b) => Number(!!b.knownVenue) - Number(!!a.knownVenue));
}