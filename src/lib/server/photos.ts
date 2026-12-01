import type { ObjectId } from 'mongodb';
import { db } from '#lib/server/db.ts';

export type PhotoDoc = {
	_id: ObjectId;
	key: string;
	userId: string;
	concertId: ObjectId | null;
	contentType: string;
	size: number;
	createdAt: Date;
};

export const photos = db.collection<PhotoDoc>('photos');
