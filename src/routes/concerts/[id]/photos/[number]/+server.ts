// sends back one of a concert's photos, 0 is the first one.
// the share page needs this because a canvas can't be saved if it has images from another site
// on it, and our photos are on R2
import { error } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { concerts } from '#lib/server/concerts.ts';
import { getObject } from '#lib/server/r2.ts';

export async function GET({ locals, params }) {
	if (!locals.user) error(401, 'You need to be logged in');
	if (!ObjectId.isValid(params.id) || !/^\d{1,4}$/.test(params.number)) {
		error(404, 'Photo not found');
	}

	// looking it up by user too means you can only get your own photos
	const concert = await concerts.findOne({
		_id: new ObjectId(params.id),
		userId: locals.user.id
	});
	const photo = concert?.photos[Number(params.number)];
	if (!photo) error(404, 'Photo not found');

	const file = await getObject(photo.key);
	if (!file) error(404, 'Photo not found');

	return new Response(file.body, {
		headers: {
			'Content-Type': photo.contentType,
			'Cache-Control': 'private, max-age=3600',
			'X-Content-Type-Options': 'nosniff'
		}
	});
}
