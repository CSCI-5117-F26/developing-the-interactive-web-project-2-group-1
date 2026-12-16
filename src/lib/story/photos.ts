// puts the user's photos on the share image. the frames are an image with holes in it, so the
// photos go on first and show through the holes
type Slot = { x: number; y: number; width: number; height: number; tilt: number };

// the hole in frames-1: where its middle is, its size, and how many degrees it's tilted
const SLOT: Slot = { x: 539, y: 785, width: 552, height: 346, tilt: -2.5 };
// photos go a little way under the frame so there's never a gap at the edge
const OVERLAP = 5;

// where 2 or more photos go, between the two papers. just a plain grid for now
const GRID = { left: 62, top: 608, width: 956, height: 364, gap: 12 };

export function drawPhotos(ctx: CanvasRenderingContext2D, photos: HTMLImageElement[]) {
	if (photos.length === 1) {
		const width = SLOT.width + OVERLAP * 2;
		const height = SLOT.height + OVERLAP * 2;
		drawPhoto(ctx, photos[0], { ...SLOT, width, height });
		return;
	}

	// up to 3 go in one row, more than that go in two
	const perRow = photos.length <= 3 ? photos.length : Math.ceil(photos.length / 2);
	const rows = Math.ceil(photos.length / perRow);
	const height = (GRID.height - GRID.gap * (rows - 1)) / rows;
	photos.forEach((photo, i) => {
		const row = Math.floor(i / perRow);
		// with 5 photos the second row only has 2, so those are wider
		const inRow = Math.min(perRow, photos.length - row * perRow);
		const width = (GRID.width - GRID.gap * (inRow - 1)) / inRow;
		const x = GRID.left + (i % perRow) * (width + GRID.gap) + width / 2;
		const y = GRID.top + row * (height + GRID.gap) + height / 2;
		drawPhoto(ctx, photo, { x, y, width, height, tilt: 0 });
	});
}

// crops the photo to fill the slot, like object-fit: cover
function drawPhoto(ctx: CanvasRenderingContext2D, photo: HTMLImageElement, slot: Slot) {
	const { width, height } = slot;
	const scale = Math.max(width / photo.width, height / photo.height);
	const cropWidth = width / scale;
	const cropHeight = height / scale;
	const cropX = (photo.width - cropWidth) / 2;
	const cropY = (photo.height - cropHeight) / 2;

	ctx.save();
	ctx.translate(slot.x, slot.y);
	ctx.rotate((slot.tilt * Math.PI) / 180);
	ctx.drawImage(photo, cropX, cropY, cropWidth, cropHeight, -width / 2, -height / 2, width, height);
	ctx.restore();
}
