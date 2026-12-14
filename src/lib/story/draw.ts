// draws the share image for a concert. it's the size of an Instagram story
import { formatConcertDate } from '#lib/dates.ts';
import type { StoryConcert } from '#lib/story/types.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const LEFT = 96;
// Instagram puts its own buttons over the top 250px or so, so start below that
const TOP = 270;

// a canvas won't wait for fonts by itself, so call this before drawing
export async function loadStoryFonts() {
	await Promise.all([
		document.fonts.load('130px Anton'),
		document.fonts.load('600 40px "Inter Variable"')
	]);
}

export function drawStory(canvas: HTMLCanvasElement, concert: StoryConcert) {
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d')!;

	ctx.fillStyle = '#1b1220';
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	ctx.fillStyle = '#ff4d6d';
	ctx.font = '600 36px "Inter Variable"';
	ctx.fillText(formatConcertDate(concert.date), LEFT, TOP + 36);

	ctx.fillStyle = '#ffffff';
	ctx.font = '130px Anton';
	ctx.fillText(concert.artist, LEFT, TOP + 200);

	ctx.fillStyle = '#c9bfd0';
	ctx.font = '600 40px "Inter Variable"';
	ctx.fillText(concert.venue + ' · ' + concert.city, LEFT, TOP + 280);
}
