import {
	S3Client,
	GetObjectCommand,
	DeleteObjectCommand,
	PutObjectCommand,
	HeadObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } from '$app/env/private';

const s3 = new S3Client({
	region: 'auto',
	endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
	credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
	requestChecksumCalculation: 'WHEN_REQUIRED',
	responseChecksumValidation: 'WHEN_REQUIRED'
});

export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// Key shape: photos/<userId>/<uuid>.jpeg
export const photoKeyPrefix = (userId: string) => `photos/${userId}/`;

export async function createUploadUrl(userId: string, contentType: string, size: number) {
	const ext = contentType.split('/')[1];
	const key = `${photoKeyPrefix(userId)}${crypto.randomUUID()}.${ext}`;
	const url = await getSignedUrl(
		s3,
		new PutObjectCommand({
			Bucket: R2_BUCKET,
			Key: key,
			ContentType: contentType,
			ContentLength: size
		}),
		{ expiresIn: 300 }
	);
	return { url, key };
}

export async function deleteFile(key: string) {
	try {
		await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
	} catch (e) {
		console.error("Couldn't delete " + key + ' from R2', e);
	}
}

// Looks up a file in R2 without downloading it
export async function getObjectInfo(key: string) {
	try {
		const head = await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }));
		return { contentType: head.ContentType ?? '', size: head.ContentLength ?? 0 };
	} catch (e) {
		if ((e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
			return null;
		throw e;
	}
}

// Downloads a file from R2, or gives back null if it isn't there
export async function getObject(key: string) {
	try {
		const file = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
		return file.Body ? { body: file.Body.transformToWebStream() } : null;
	} catch (e) {
		if ((e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
			return null;
		throw e;
	}
}
