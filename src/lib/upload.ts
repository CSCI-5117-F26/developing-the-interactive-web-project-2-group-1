import type {
	SavePhotoRequest,
	SavePhotoResponse,
	UploadUrlRequest,
	UploadUrlResponse
} from '#lib/types.ts';

export async function resizeImage(file: File, maxEdge = 2048, quality = 0.85): Promise<Blob> {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new Error(`This browser can't read "${file.name}". Try a JPEG or PNG.`);
	}

	const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode image'))),
			'image/jpeg',
			quality
		)
	);
}

/** Resizes image, uploads it to R2 with a presigned URL, then saves a photo record. */
export async function uploadPhoto(file: File): Promise<{ id: string; key: string; blob: Blob }> {
	const blob = await resizeImage(file);

	const req: UploadUrlRequest = { contentType: blob.type, size: blob.size };
	const res = await fetch('/api/uploads', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(req)
	});
	if (!res.ok) {
		const { message } = await res.json().catch(() => ({ message: res.statusText }));
		throw new Error(`Couldn't start upload: ${message}`);
	}
	const { url, key }: UploadUrlResponse = await res.json();

	const put = await fetch(url, {
		method: 'PUT',
		headers: { 'Content-Type': blob.type },
		body: blob
	});
	if (!put.ok) throw new Error(`R2 rejected the upload (${put.status})`);

	const saveReq: SavePhotoRequest = { key };
	const save = await fetch('/api/photos', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(saveReq)
	});
	if (!save.ok) {
		const { message } = await save.json().catch(() => ({ message: save.statusText }));
		throw new Error(`Failed to save photo: ${message}`);
	}
	const { id }: SavePhotoResponse = await save.json();

	return { id, key, blob };
}
