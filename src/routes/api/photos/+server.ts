import { error } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { ALLOWED_TYPES, MAX_BYTES, getObjectInfo, photoKeyPrefix } from '#lib/server/r2.ts';
import { concerts, deletePhoto, type ConcertPhoto } from '#lib/server/concerts.ts';
import type { SavePhotoRequest } from '#lib/types.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	let body: Partial<SavePhotoRequest>;
	try {
		body = await request.json();
	} catch {
		error(400, 'Expected a JSON body');
	}

	const { concertId, key } = body;

	if (typeof concertId !== 'string' || !/^[0-9a-f]{24}$/i.test(concertId)) {
		error(400, 'concertId is invalid');
	}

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

	const photo: ConcertPhoto = {
		key,
		contentType: info.contentType,
		size: info.size,
		createdAt: new Date()
	};

	const _id = new ObjectId(concertId);
	const result = await concerts.updateOne(
		{ _id, userId: locals.user.id, 'photos.key': { $ne: key } },
		{ $push: { photos: photo }, $set: { updatedAt: new Date() } }
	);

	if (result.matchedCount === 0) {
		const owned = await concerts.countDocuments({ _id, userId: locals.user.id }, { limit: 1 });
		if (!owned) error(404, 'Concert not found');
	}

	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	const body = await request.json().catch(() => null);
	if (typeof body?.concertId !== 'string' || typeof body?.key !== 'string') {
		error(400, 'concertId and key are required');
	}

	const deleted = await deletePhoto(body.concertId, locals.user.id, body.key);
	if (!deleted) error(404, 'Photo not found');

	return new Response(null, { status: 204 });
};
