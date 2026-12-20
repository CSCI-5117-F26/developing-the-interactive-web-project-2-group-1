import { db } from '#lib/server/db.ts';
import { SERPAPI_API_KEY } from '$app/env/private'

const CACHE_TIME_HRS = 36;// how long we use cahce before we search again

export class SerpApiError extends Error { }

export type DiscoverEvent = {
    title: string;
    when: string;
    isoDate: string | null;
    venue: string | null;
    link: string | null;
    ticketLink: string | null;
    ticketSource: string | null;
    image: string | null;
};

// the parts of a SerpAPI result we use
type SerpEvent = {
    title: string;
    date?: { start_date?: string; when?: string };
    venue?: { name?: string };
    link?: string;
    ticket_info?: { link?: string; source?: string }[];
    image?: string;
    thumbnail?: string;
};

const cache = db.collection<{ key: string; events: DiscoverEvent[]; fetchedAt: Date }>('discover_cache');

function toIsoDate(text?: string) {
    const parsed = new Date(`${text} ${new Date().getFullYear()}`);
    if (!text || isNaN(parsed.getTime())) return null;

    const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;// incase event started before midnight the day before or server time is weird, arbitrary can change to 2 days or 1 day before

    if (parsed.getTime() < threeDaysAgo) parsed.setFullYear(parsed.getFullYear() + 1);

    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${parsed.getFullYear()}-${month}-${day}`;
}
// search api, we have 250 searches a month so I added cache, but this is the first search
async function searchSerpApi(city: string): Promise<DiscoverEvent[]> {
    if (!SERPAPI_API_KEY) throw new SerpApiError("Concert search isn't set up yet");

    const params = new URLSearchParams({
        engine: 'google_events',
        q: `concerts in ${city}`,
        hl: 'en',
        gl: 'us',
        api_key: SERPAPI_API_KEY,
    });
    const res = await fetch(`https://serpapi.com/search.json?${params}`, {
        signal: AbortSignal.timeout(20_000) // give up after 20 seconds
    });
    const data = await res.json();

    if (!res.ok) throw new SerpApiError(data.error ?? `SerpAPI ERROR  ${res.status}`);
    return (data.events_results ?? []).map((e: SerpEvent) => ({
        title: e.title,
        when: e.date?.when ?? '',
        isoDate: toIsoDate(e.date?.start_date),
        venue: e.venue?.name ?? null,
        link: e.link ?? null,
        ticketLink: e.ticket_info?.[0]?.link ?? null,
        ticketSource: e.ticket_info?.[0]?.source ?? null,
        image: e.image ?? e.thumbnail ?? null,
    }));
}

//this is the cache check frist, we check if we have data and if its fresh otherwise expend another search token
export async function discoverConcerts(city: string) {
    const key = city.trim().toLowerCase();
    const cached = await cache.findOne({ key });
    const ageHours = cached ? (Date.now() - cached.fetchedAt.getTime()) / 3_600_000 : Infinity;
    if (cached && ageHours < CACHE_TIME_HRS) return cached;
    try {
        const events = await searchSerpApi(city.trim());
        const fresh = { key, events, fetchedAt: new Date() };
        await cache.updateOne({ key }, { $set: fresh }, { upsert: true });
        return fresh;
    } catch (err) {
        if (cached) return cached;
        throw err;
    }
}