import { error, json } from '@sveltejs/kit';
import { ALLOWED_TYPES, MAX_BYTES, createUploadUrl } from '#lib/server/r2.ts';
import type { UploadUrlRequest, UploadUrlResponse } from '#lib/types.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	let body: Partial<UploadUrlRequest>;
	try {
		body = await request.json();
	} catch {
		error(400, 'Expected a JSON body');
	}

	const { contentType, size } = body;

	if (
		typeof contentType !== 'string' ||
		!(ALLOWED_TYPES as readonly string[]).includes(contentType)
	) {
		error(415, `contentType must be one of: ${ALLOWED_TYPES.join(', ')}`);
	}
	if (typeof size !== 'number' || !Number.isInteger(size) || size <= 0) {
		error(400, 'size must be a positive integer');
	}
	if (size > MAX_BYTES) {
		error(413, `File is too large (max ${MAX_BYTES / 1024 / 1024} MB)`);
	}

	const result: UploadUrlResponse = await createUploadUrl(locals.user.id, contentType, size);
	return json(result);
};
