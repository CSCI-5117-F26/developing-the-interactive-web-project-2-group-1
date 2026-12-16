// loads the images for a style. every one is the full 1080 x 1920, with the art already in the
// right spot, so they just get stacked on top of each other
import type { StoryStyle } from '#lib/story/types.ts';

// null means that image didn't load
type Art = HTMLImageElement | null;
export type StoryArt = {
	style: StoryStyle;
	photoCount: number;
	layers: Art[];
	frames: Art;
	sticker: Art;
};

// only gets the images that are needed for this many photos
export async function loadArt(style: StoryStyle, photoCount: number): Promise<StoryArt> {
	const files = photoCount > 0 ? style.photoLayers : style.layers;
	const [layers, frames, sticker] = await Promise.all([
		Promise.all(files.map((file) => loadImage(style.folder + file))),
		photoCount > 0 ? loadImage(style.folder + 'frames-' + photoCount + '-warm.png') : null,
		style.sticker ? loadImage(style.folder + style.sticker.file) : null
	]);
	return { style, photoCount, layers, frames, sticker };
}

// gives back null if the image is missing, so everything else can still be drawn without it
export async function loadImage(url: string) {
	const image = new Image();
	// without this, the canvas can't be saved once it has an image from another site on it
	image.crossOrigin = 'anonymous';
	image.src = url;
	try {
		await image.decode();
		return image;
	} catch {
		return null;
	}
}
