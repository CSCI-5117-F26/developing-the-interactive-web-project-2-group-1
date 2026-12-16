// puts the user's photos on the share image. the frames are an image with holes in it, so the
// photos go on first and show through the holes
type Slot = { x: number; y: number; width: number; height: number; tilt: number };
// crop is which part shows: 0 is the left or top, 0.5 is the middle, 1 is the right or bottom
export type StoryPhoto = { image: HTMLImageElement; crop: number };

// the holes in frames-1, frames-2 and so on: where the middle is, the size, and how many degrees
// it's tilted. the frames overlap a bit, and the first photo's frame is on top
const SLOTS: Slot[][] = [
	[{ x: 539, y: 785, width: 552, height: 346, tilt: -2.5 }],
	[
		{ x: 289, y: 779, width: 468, height: 330, tilt: -3 },
		{ x: 789, y: 781, width: 468, height: 330, tilt: 2.5 }
	],
	[
		{ x: 540, y: 779, width: 396, height: 346, tilt: -1.5 },
		{ x: 205, y: 783, width: 318, height: 286, tilt: -5 },
		{ x: 875, y: 787, width: 318, height: 286, tilt: 4.5 }
	],
	[
		{ x: 177, y: 771, width: 272, height: 298, tilt: -4.5 },
		{ x: 423, y: 793, width: 272, height: 298, tilt: 3 },
		{ x: 661, y: 773, width: 272, height: 298, tilt: -2.5 },
		{ x: 905, y: 789, width: 272, height: 298, tilt: 4.5 }
	],
	[
		{ x: 540, y: 779, width: 356, height: 346, tilt: -1.5 },
		{ x: 208, y: 688, width: 318, height: 171, tilt: -4 },
		{ x: 872, y: 690, width: 318, height: 171, tilt: 3.5 },
		{ x: 200, y: 886, width: 318, height: 171, tilt: 3 },
		{ x: 880, y: 884, width: 318, height: 171, tilt: -3.5 }
	],
	[
		{ x: 163, y: 779, width: 236, height: 338, tilt: -3 },
		{ x: 917, y: 779, width: 236, height: 338, tilt: 3 },
		{ x: 412, y: 688, width: 268, height: 171, tilt: 3 },
		{ x: 670, y: 690, width: 268, height: 171, tilt: -3 },
		{ x: 408, y: 884, width: 268, height: 171, tilt: -2.5 },
		{ x: 672, y: 886, width: 268, height: 171, tilt: 2.5 }
	]
];
// photos go a little way under the frame so there's never a gap at the edge
const OVERLAP = 5;

export function drawPhotos(ctx: CanvasRenderingContext2D, photos: StoryPhoto[]) {
	const slots = SLOTS[photos.length - 1];
	// backwards, so the first one ends up on top
	for (let i = photos.length - 1; i >= 0; i--) {
		drawPhoto(ctx, photos[i], slots[i]);
	}
}

// crops the photo to fill the slot, like object-fit: cover
function drawPhoto(ctx: CanvasRenderingContext2D, { image, crop }: StoryPhoto, slot: Slot) {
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
	ctx.restore();
}
