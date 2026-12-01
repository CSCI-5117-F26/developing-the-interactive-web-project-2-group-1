export type UploadUrlRequest = { contentType: string; size: number };
export type UploadUrlResponse = { url: string; key: string };
export type SavePhotoRequest = { key: string };
export type SavePhotoResponse = { id: string; key: string };
