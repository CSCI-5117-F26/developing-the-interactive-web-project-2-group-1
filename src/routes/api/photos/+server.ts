import { error, json } from '@sveltejs/kit';
import { ALLOWED_TYPES, MAX_BYTES, getObjectInfo, photoKeyPrefix } from '#lib/server/r2.ts';
import { photos } from '#lib/server/photos.ts';
import type { SavePhotoRequest, SavePhotoResponse } from '#lib/types.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	let body: Partial<SavePhotoRequest>;
	try {
		body = await request.json();
	} catch {
		error(400, 'Expected a JSON body');
	}

	const { key } = body;

	// Only accept keys from this user's own folder
	if (typeof key !== 'string' || !key.startsWith(photoKeyPrefix(locals.user.id))) {
		error(403, 'Not your upload');
	}

	// Make sure the upload actually made it to R2
	const info = await getObjectInfo(key);
	if (!info) error(404, 'Upload not found in storage');
	if (!(ALLOWED_TYPES as readonly string[]).includes(info.contentType) || info.size > MAX_BYTES) {
		error(400, 'Uploaded file is not an allowed image');
	}

	const photo = await photos.findOneAndUpdate(
		{ key },
		{
			$setOnInsert: {
				key,
				userId: locals.user.id,
				concertId: null,
				contentType: info.contentType,
				size: info.size,
				createdAt: new Date()
			}
		},
		{ upsert: true, returnDocument: 'after' }
	);
	if (!photo) error(500, 'Failed to save photo');

	const result: SavePhotoResponse = { id: photo._id.toString(), key: photo.key };
	return json(result, { status: 201 });
};
