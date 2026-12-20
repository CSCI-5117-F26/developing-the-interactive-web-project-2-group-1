// puts the user's photos on the share image. the frames are an image with holes in it, so the
// photos go on first and show through the holes
import type { Slot, StoryStyle } from '#lib/story/types.ts';

// crop is which part shows: 0 is the left or top, 0.5 is the middle, 1 is the right or bottom
export type StoryPhoto = { image: HTMLImageElement; crop: number };

// photos go a little way under the frame so there's never a gap at the edge
const OVERLAP = 5;

export function drawPhotos(ctx: CanvasRenderingContext2D, photos: StoryPhoto[], style: StoryStyle) {
	const slots = style.slots[photos.length - 1];
	// backwards, so the first one ends up on top
	for (let i = photos.length - 1; i >= 0; i--) {
		drawPhoto(ctx, photos[i], slots[i], style.photoInks);
	}
}

// crops the photo to fill the slot, like object-fit: cover
function drawPhoto(
	ctx: CanvasRenderingContext2D,
	{ image, crop }: StoryPhoto,
	slot: Slot,
	inks: StoryStyle['photoInks']
) {
	const width = slot.width + OVERLAP * 2;
	const height = slot.height + OVERLAP * 2;
	const scale = Math.max(width / image.width, height / image.height);
	const cropWidth = width / scale;
	const cropHeight = height / scale;
	const cropX = (image.width - cropWidth) * crop;
	const cropY = (image.height - cropHeight) * crop;

	ctx.save();
	ctx.translate(slot.x, slot.y);
	ctx.rotate((slot.tilt * Math.PI) / 180);
	ctx.drawImage(image, cropX, cropY, cropWidth, cropHeight, -width / 2, -height / 2, width, height);
	if (inks) {
		// take the color out and brighten it, then turn the white into one ink and the black into the other
		for (const [blend, color] of [
			['color', '#000'],
			['color-dodge', '#666'],
			['multiply', inks.light],
			['screen', inks.dark]
		] as const) {
			ctx.globalCompositeOperation = blend;
			ctx.fillStyle = color;
			ctx.fillRect(-width / 2, -height / 2, width, height);
		}
	}
	ctx.restore();
}
