// POST a ticket photo (or PDF) here and get back what Gemini read off it.
// the browser sends it as form data with the file under "file"
import { error, json } from '@sveltejs/kit';
import { scanConcert, ScanError } from '#lib/server/scan.js';

// what Gemini can read. heic/heif is what iPhones save photos as
const ALLOWED_TYPES = new Set([
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/heic',
	'image/heif',
	'application/pdf'
]);

// Vercel rejects anything over 4.5 MB, so stop a bit before that.
// the scan page shrinks photos before uploading, so this should rarely happen
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST({ request, locals }) {
	// hooks.server.ts already sends logged-out users away, this is just in case
	if (!locals.user) error(401, 'You need to be logged in to scan');

	const form = await request.formData().catch(() => null);
	const file = form?.get('file');
	if (!(file instanceof File)) error(400, 'No file uploaded');
	if (!ALLOWED_TYPES.has(file.type)) {
		error(415, `Can't scan that kind of file (${file.type || 'unknown'}). Use a photo or a PDF.`);
	}
	if (file.size > MAX_BYTES) error(413, 'That file is too big, try a smaller photo');

	try {
		const scan = await scanConcert(new Uint8Array(await file.arrayBuffer()), file.type);
		return json(scan);
	} catch (e) {
		console.error('scan failed', e);
		// ScanError means Gemini answered but we couldn't use it (bad JSON or out of quota)
		if (e instanceof ScanError) error(502, e.message);
		error(500, 'Something went wrong scanning that, try again');
	}
}
