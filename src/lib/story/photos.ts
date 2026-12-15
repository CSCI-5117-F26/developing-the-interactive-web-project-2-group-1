// puts the user's photos on the share image. the frames are an image with holes in it, so the
// photos go on first and show through the holes
type Slot = { x: number; y: number; width: number; height: number; tilt: number };

// the hole in frames-1: where its middle is, its size, and how many degrees it's tilted
const SLOT: Slot = { x: 539, y: 785, width: 552, height: 346, tilt: -2.5 };
// photos go a little way under the frame so there's never a gap at the edge
const OVERLAP = 5;

export function drawPhoto(ctx: CanvasRenderingContext2D, photo: HTMLImageElement) {
	const width = SLOT.width + OVERLAP * 2;
	const height = SLOT.height + OVERLAP * 2;

	// crop it to fill the slot, like object-fit: cover
	const scale = Math.max(width / photo.width, height / photo.height);
	const cropWidth = width / scale;
	const cropHeight = height / scale;
	const cropX = (photo.width - cropWidth) / 2;
	const cropY = (photo.height - cropHeight) / 2;

	ctx.save();
	ctx.translate(SLOT.x, SLOT.y);
	ctx.rotate((SLOT.tilt * Math.PI) / 180);
	ctx.drawImage(photo, cropX, cropY, cropWidth, cropHeight, -width / 2, -height / 2, width, height);
	ctx.restore();
}
