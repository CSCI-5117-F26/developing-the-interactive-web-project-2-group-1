// draws the share image for a concert. it's the size of an Instagram story
import { formatConcertDate } from '#lib/dates.ts';
import type { StoryConcert, StorySet } from '#lib/story/types.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const LEFT = 96;
// Instagram puts its own buttons over the top 250px or so, so start below that
const TOP = 270;
const SETLIST_TOP = TOP + 390;
const LINE = 48;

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

	drawSetlist(ctx, concert.sets);
}

function drawSetlist(ctx: CanvasRenderingContext2D, sets: StorySet[]) {
	let y = SETLIST_TOP;

	if (sets.length === 0) {
		ctx.fillStyle = '#c9bfd0';
		ctx.font = '600 34px "Inter Variable"';
		ctx.fillText('No setlist saved for this show', LEFT, y);
		return;
	}

	// keep counting through the encore instead of starting over at 1
	let number = 1;
	for (const set of sets) {
		if (set.label) {
			// a little extra room above the label, unless it's the first thing in the list
			if (y > SETLIST_TOP) y += 20;
			ctx.fillStyle = '#ff4d6d';
			ctx.font = '600 26px "Inter Variable"';
			ctx.fillText(set.label, LEFT, y);
			y += LINE;
		}

		ctx.font = '600 34px "Inter Variable"';
		for (const song of set.songs) {
			// line the numbers up on the right so 9 and 10 end in the same spot
			ctx.textAlign = 'right';
			ctx.fillStyle = '#8d7f96';
			ctx.fillText(String(number), LEFT + 44, y);

			ctx.textAlign = 'left';
			ctx.fillStyle = '#ffffff';
			ctx.fillText(song, LEFT + 68, y);

			y += LINE;
			number++;
		}
	}
}
