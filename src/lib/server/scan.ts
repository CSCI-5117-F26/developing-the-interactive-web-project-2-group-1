// Sends a photo of a ticket (or a screenshot, PDF, pasted email, etc.) to Gemini
// and gets back the artist, venue, date and so on as JSON.
import { GoogleGenAI, ApiError } from '@google/genai';
import { z } from 'zod';
import { GEMINI_API_KEY } from '$app/env/private';

// lite goes first because it's way faster (under a second) and read every ticket
// just as well in testing. if it's busy or out of free scans for the day
// (~20 per model), we use the other one
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash'];

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// This is the shape we make Gemini answer in. Every field has to be there, but
// it can say null when something isn't on the ticket, so it doesn't make stuff up.
export const ConcertScan = z.object({
	is_concert: z.boolean().describe('True only if this is about a live music event.'),
	source_type: z
		.enum([
			'paper_ticket',
			'mobile_ticket',
			'email_confirmation',
			'wristband',
			'poster',
			'screenshot',
			'other'
		])
		.describe('What kind of thing was scanned.'),
	artist: z
		.string()
		.nullable()
		.describe('Headlining performer exactly as printed. Not the tour name, promoter, or venue.'),
	supporting_acts: z.array(z.string()).describe('Openers / other billed acts. Empty list if none.'),
	tour_name: z.string().nullable().describe('Tour name if printed, else null.'),
	venue: z.string().nullable().describe('Venue name only, no address, room, or seat info.'),
	city: z.string().nullable().describe('City name only, in English, no state or ZIP.'),
	state_or_region: z.string().nullable().describe('State/province/region code or name if shown.'),
	country: z.string().nullable().describe('ISO 3166-1 alpha-2 code, e.g. US, GB.'),
	date: z
		.string()
		.nullable()
		.describe('Performance date as YYYY-MM-DD. Never the purchase or email date.'),
	confidence: z
		.number()
		.describe('0 to 1: how sure you are that artist, venue AND date are all correct.'),
	notes: z
		.string()
		.nullable()
		.describe("Anything ambiguous, e.g. 'year not printed', 'two dates shown'.")
});

export type ConcertScan = z.infer<typeof ConcertScan>;

// ---------- Model prompt ---------- (Written by Claude)
const SYSTEM_PROMPT = `You extract concert details from ONE image or document. It may be a paper ticket,
a mobile/wallet ticket screenshot, an order-confirmation email, a wristband, a poster,
or something that is not a concert at all.

Rules:
1. Output ONLY the JSON object defined by the schema. Every key must be present.
2. Use null for anything not clearly visible. Never fill gaps from outside knowledge.
   Only exception: infer \`country\` from an unambiguous city/state (e.g. "Minneapolis, MN" -> "US").
3. artist = the headliner as printed. Ignore promoter lines ("Live Nation presents",
   "AEG Presents"), tour names, and venue names. With multiple acts, the headliner is
   usually the largest, the first, or the one after "presents"; the rest go in supporting_acts.
   Strip subtitles after a dash or colon: "El Monstero - A Tribute to Pink Floyd" -> "El Monstero",
   "boygenius: the tour" -> "boygenius" (put the subtitle in tour_name if it is a tour name).
4. venue = venue name only ("First Avenue", not "First Avenue Mainroom, 701 N 1st Ave").
5. city = city only ("Saint Paul", not "St. Paul, MN 55102").
6. date = the PERFORMANCE date in YYYY-MM-DD. Ignore order dates, purchase dates,
   email sent dates, and door/show times. If the year is not printed but another date in
   the same document makes it certain, use it and say so in notes; otherwise date = null
   and write what you saw (e.g. "Sat Jun 10, no year") in notes.
7. Correct obvious OCR damage only when certain ("Ph0ebe Bridgers" -> "Phoebe Bridgers").
8. If it is not a live music event: is_concert=false, source_type as best fits,
   all other fields null (supporting_acts = []), confidence = 0.
9. If several events appear (e.g. a multi-ticket email), extract the most prominent one
   and mention the others in notes.
`;

const JUNK = new Set(['', 'n/a', 'na', 'none', 'null', 'unknown', 'tbd', 'tba', '-']);

export class ScanError extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// squash extra spaces, and treat things like "N/A" or "TBD" as empty
function cleanStr(v: string | null): string | null {
	if (v === null) return null;
	const s = v.split(/\s+/).filter(Boolean).join(' ');
	return JUNK.has(s.toLowerCase()) ? null : s;
}

// makes sure it's YYYY-MM-DD and an actual date (no Feb 30th)
function isValidDate(s: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
	const d = new Date(s + 'T00:00:00Z');
	return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Tidy up what Gemini sends back so the setlist.fm search gets clean values.
function clean(scan: ConcertScan): ConcertScan {
	const d: ConcertScan = {
		...scan,
		artist: cleanStr(scan.artist),
		tour_name: cleanStr(scan.tour_name),
		venue: cleanStr(scan.venue),
		city: cleanStr(scan.city),
		state_or_region: cleanStr(scan.state_or_region),
		country: cleanStr(scan.country),
		date: cleanStr(scan.date),
		notes: cleanStr(scan.notes),
		supporting_acts: scan.supporting_acts
			.map((a) => a.trim())
			.filter((a) => a && !JUNK.has(a.toLowerCase()))
	};
	if (d.date && !isValidDate(d.date)) {
		d.notes = `${d.notes ?? ''} [unparseable date: ${d.date}]`.trim();
		d.date = null;
	}
	if (d.country) d.country = d.country.toUpperCase().slice(0, 2);
	d.confidence = Math.max(0, Math.min(1, Number(d.confidence) || 0));
	return d;
}

// Calls Gemini. if a model is overloaded (503) or out of free scans (429) we don't
// sit around waiting on it, we just try the other one. if both fail we give it
// one more go after a couple seconds, then give up
async function generate(contents: unknown[]): Promise<string> {
	for (let round = 0; round < 2; round++) {
		if (round > 0) await sleep(2000);
		for (const model of MODELS) {
			try {
				const resp = await ai.models.generateContent({
					model,
					contents: contents as never,
					config: {
						systemInstruction: SYSTEM_PROMPT,
						responseMimeType: 'application/json',
						responseJsonSchema: z.toJSONSchema(ConcertScan)
					}
				});
				return resp.text ?? '';
			} catch (e) {
				const busy = e instanceof ApiError && (e.status === 429 || e.status >= 500);
				if (!busy) throw e;
				console.warn(
					`${model} is busy or out of quota (${(e as ApiError).status}), trying the next one`
				);
			}
		}
	}
	throw new ScanError('Gemini is busy or out of free scans right now. Try again in a bit.');
}

export async function scanConcert(data: Uint8Array, mimeType: string): Promise<ConcertScan> {
	const content = mimeType.startsWith('text/')
		? { text: new TextDecoder().decode(data) }
		: { inlineData: { data: Buffer.from(data).toString('base64'), mimeType } };
	const contents = [
		{ role: 'user', parts: [content, { text: 'Extract the concert details from this.' }] }
	];

	let lastErr: unknown;
	for (let i = 0; i < 2; i++) {
		// if the JSON comes back broken, give it one more shot
		const text = await generate(contents);
		try {
			return clean(ConcertScan.parse(JSON.parse(text)));
		} catch (e) {
			lastErr = e;
		}
	}
	throw new ScanError(`Gemini returned invalid JSON twice: ${lastErr}`);
}
