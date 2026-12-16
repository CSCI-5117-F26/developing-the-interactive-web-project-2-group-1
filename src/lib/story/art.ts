// loads the images that go behind the text. every one is the full 1080 x 1920, with the art
// already in the right spot, so they just get stacked on top of each other
const FOLDER = '/story/scrapbook/';
const FILES = {
	background: 'background-warm.jpg',
	titlePaper: 'title-paper-warm.png',
	setlistPaper: 'setlist-paper-warm.png',
	setlistPaperShort: 'setlist-paper-short-warm.png',
	tape: 'tape-warm.png',
	underline: 'underline-warm.png',
	iWasThere: 'i-was-there-warm.png'
};

type ArtName = keyof typeof FILES;
// null means that image didn't load
export type StoryArt = Record<ArtName, HTMLImageElement | null>;

export async function loadArt() {
	const art = {} as StoryArt;
	await Promise.all(
		(Object.keys(FILES) as ArtName[]).map(async (name) => {
			art[name] = await loadImage(FOLDER + FILES[name]);
		})
	);
	return art;
}

// every number of photos has its own frames image, so only get the one that's needed
export function loadFrames(photoCount: number) {
	return loadImage(FOLDER + 'frames-' + photoCount + '-warm.png');
}

// gives back null if the image is missing, so everything else can still be drawn without it
export async function loadImage(url: string) {
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
		return image;
	} catch {
		return null;
	}
}
