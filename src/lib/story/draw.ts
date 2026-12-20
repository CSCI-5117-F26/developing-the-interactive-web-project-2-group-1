// draws the share image for a concert. it's always 1080 x 1920, the size of an Instagram story.
// all the art is images, only the text and the user's photos are added here
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import { formatConcertDate } from '#lib/dates.ts';
import type { StoryArt } from '#lib/story/art.ts';
import { drawPhotos, type StoryPhoto } from '#lib/story/photos.ts';
import { Typesetter, type Font } from '#lib/story/text.ts';
import type { StoryConcert, StorySet, StoryStyle } from '#lib/story/types.ts';

const WIDTH = 1080;
const HEIGHT = 1920;

// where the text goes. these match the art, so if the papers move these have to move too.
// Instagram covers about the top 250px and bottom 320px, so it all stays between those
const KICKER_Y = 286;
const NAME_TOP = 306;
const NAME_BOTTOM = 456;
const PLACE_Y = 526;
// the first song sits on the first notebook line, and the lines are 44px apart. long setlists
// ignore the lines and go tighter
const LINE = 44;
const TIGHT_LINE = 29;
type ListSpot = { titleY: number; firstSongY: number; lines: number; tightLines: number };
const TALL_LIST: ListSpot = { titleY: 672, firstSongY: 726, lines: 20, tightLines: 29 };
// there's less room when a photo is on there
const SHORT_LIST: ListSpot = { titleY: 1048, firstSongY: 1102, lines: 11, tightLines: 16 };
const COLUMN_GAP = 40;

const MONO: Font = { family: '"IBM Plex Mono"', weight: 700, upper: true };
const KICKER: Font = { family: '"IBM Plex Mono"', weight: 600, spacing: 0.1, upper: true };
const INTER: Font = { family: '"Inter Variable"', weight: 500 };
const HEAVY: Font = { family: '"Inter Variable"', weight: 900, leading: 1.08 };

// a canvas won't wait for fonts by itself, so call this before drawing. the fonts are split up
// by alphabet, so pass the concert to get the files with the letters it uses
export async function loadStoryFonts(style: StoryStyle, concert: StoryConcert) {
	const text = 'AZaz09' + JSON.stringify(concert) + JSON.stringify(concert).toUpperCase();
	await Promise.all(
		[style.titleFont, style.labelFont, MONO, KICKER, INTER, HEAVY].map((font) =>
			document.fonts.load(font.weight + ' 40px ' + font.family, text)
		)
	);
}

export function drawStory(
	canvas: HTMLCanvasElement,
	concert: StoryConcert,
	art: StoryArt,
	photos: StoryPhoto[]
) {
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d')!;
	const type = new Typesetter(ctx);
	const { style } = art;

	ctx.fillStyle = style.paper;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	const layer = (image: HTMLImageElement | null) => {
		if (image) ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
	};
	art.layers.forEach(layer);
	if (photos.length > 0) drawPhotos(ctx, photos, style);
	layer(art.frames);

	type.draw(style.kicker, style.left, KICKER_Y, KICKER, 22, style.accent);
	drawArtist(ctx, type, style, concert.artist);
	drawPlaceAndDate(type, style, concert);
	drawSetlist(type, style, concert.sets, photos.length > 0 ? SHORT_LIST : TALL_LIST);

	// the sticker only goes on if no songs are in the way
	const spot = style.sticker;
	const covered = type.boxes.some(
		(box) => spot && box.r > spot.left && box.b > spot.top && box.t < spot.bottom
	);
	if (!covered) layer(art.sticker);
}

// the artist's name in big letters, as big as fits
function drawArtist(
	ctx: CanvasRenderingContext2D,
	type: Typesetter,
	style: StoryStyle,
	name: string
) {
	// the title fonts only have Latin letters, so names in Japanese, Cyrillic etc. use a heavy font
	const font = /[^ -\u024f\u2000-\u206f]/.test(name) ? HEAVY : style.titleFont;
	// long names go onto 2 or 3 lines and get smaller instead of running off the side.
	// the 14 is room for the slant
	const { lines, size: widest } = type.fit(name, font, style.right - style.left - 14, 170);

	// how far down each line is from the top of the name. never lets one line's tails touch the
	// accents on the next one
	const measure = (size: number) => {
		let y = 0;
		let below = 0;
		const ys = lines.map((line, i) => {
			const ink = type.ink(line, font, size);
			y += i === 0 ? ink.up : Math.max(size * font.leading!, below + ink.up + size * 0.06);
			below = ink.down;
			return y;
		});
		return { ys, height: y + below };
	};

	// shrink it if it's too tall for the space above the venue and date
	const size = Math.min(1, (NAME_BOTTOM - NAME_TOP) / measure(widest).height) * widest;
	const { ys, height } = measure(size);
	lines.forEach((line, i) => {
		const y = NAME_BOTTOM - height + ys[i];
		ctx.save();
		ctx.transform(1, 0, -style.slant, 1, y * style.slant, 0);
		if (style.titleShadow) {
			type.draw(line, style.left + size * 0.045, y + size * 0.035, font, size, style.titleShadow);
		}
		let fill: string | CanvasGradient = style.ink;
		if (style.titleGradient) {
			fill = ctx.createLinearGradient(0, y - type.ink(line, font, size).up, 0, y);
			for (const [at, color] of style.titleGradient) fill.addColorStop(at, color);
		}
		type.draw(line, style.left, y, font, size, fill);
		ctx.restore();
	});
}

// venue on the left, date on the right
function drawPlaceAndDate(type: Typesetter, style: StoryStyle, concert: StoryConcert) {
	const date = formatConcertDate(concert.date);
	const dateWidth = type.draw(date, style.right, PLACE_Y, MONO, 26, style.ink, { align: 'right' });
	const room = style.right - style.left - dateWidth - 40;

	// there's only space for two lines on the paper
	const place = concert.venue + ' / ' + concert.city;
	let size = 26;
	while (size > 14 && type.wrap(place, MONO, size, room).length > 2) size--;
	type.wrap(place, MONO, size, room).forEach((line, i) => {
		type.draw(line, style.left, PLACE_Y + i * 32, MONO, size, style.ink);
	});
}

// one thing in the setlist: a set's label, or a song that can wrap onto more lines
type Row = { label: string; number: number; lines: string[] };

type Layout = {
	columns: Row[][];
	size: number;
	line: number; // px between lines
	columnWidth: number;
	numberWidth: number;
	hidden: number; // songs that didn't fit at all
};

function drawSetlist(type: Typesetter, style: StoryStyle, sets: StorySet[], spot: ListSpot) {
	const { left, right, ink, accent, labelFont } = style;
	type.draw(style.listTitle, left, spot.titleY, labelFont, 36, accent);
	if (sets.length === 0) {
		type.draw('No setlist saved for this show', left, spot.firstSongY, INTER, 32, ink);
		return;
	}

	const total = sets.reduce((n, set) => n + set.songs.length, 0);
	const count = total + (total === 1 ? ' song' : ' songs');
	type.draw(count, right, spot.titleY, MONO, 22, accent, { align: 'right' });

	const { columns, size, line, columnWidth, numberWidth, hidden } = pickLayout(
		type,
		sets,
		spot,
		right - left
	);
	columns.forEach((column, c) => {
		const x = left + c * (columnWidth + COLUMN_GAP);
		let y = spot.firstSongY;
		for (const row of column) {
			if (row.label) {
				type.draw(row.label, x, y, labelFont, size * 0.95, accent);
			} else {
				// numbers line up on the right so 9 and 10 end in the same spot
				type.draw(String(row.number), x + numberWidth - size * 0.6, y, INTER, size, accent, {
					align: 'right'
				});
			}
			for (const text of row.lines) {
				type.draw(text, x + numberWidth, y, INTER, size, ink);
				y += line;
			}
			if (row.label) y += line;
		}
		if (hidden > 0 && c === columns.length - 1) {
			type.draw('+ ' + hidden + ' more', x + numberWidth, y, INTER, size, accent);
		}
	});
}

// biggest text that fits: one column, then two, then two or three with the lines closer together
function pickLayout(type: Typesetter, sets: StorySet[], spot: ListSpot, width: number): Layout {
	for (const [columns, size] of [
		[1, 34],
		[1, 30],
		[2, 32],
		[2, 28],
		[2, 24]
	]) {
		const layout = layOut(type, sets, width, columns, size, LINE, spot.lines);
		if (layout.hidden === 0) return layout;
	}
	for (const [columns, size] of [
		[2, 21],
		[3, 19]
	]) {
		const layout = layOut(type, sets, width, columns, size, TIGHT_LINE, spot.tightLines);
		if (layout.hidden === 0) return layout;
	}
	// still too long, so leave a line at the bottom to say how many are missing
	return layOut(type, sets, width, 3, 19, TIGHT_LINE, spot.tightLines - 1);
}

// works out which rows go in which column, with room for maxLines in each one
function layOut(
	type: Typesetter,
	sets: StorySet[],
	width: number,
	count: number,
	size: number,
	line: number,
	maxLines: number
): Layout {
	const columnWidth = (width - (count - 1) * COLUMN_GAP) / count;
	const total = sets.reduce((n, set) => n + set.songs.length, 0);
	const numberWidth = type.width(String(total), INTER, size) + size * 0.6;

	const rows: Row[] = [];
	let number = 1;
	for (const set of sets) {
		if (set.label) rows.push({ label: set.label, number: 0, lines: [] });
		for (const song of set.songs) {
			const lines = type.wrap(song, INTER, size, columnWidth - numberWidth);
			rows.push({ label: '', number: number++, lines });
		}
	}

	const columns: Row[][] = [[]];
	let used = 0;
	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		const tall = row.label ? 1 : row.lines.length;
		// don't leave a label at the bottom of a column without its first song
		const need = row.label ? 1 + rows[i + 1].lines.length : tall;

		if (used + need > maxLines) {
			if (columns.length === count) {
				const placed = rows.slice(0, i).filter((r) => !r.label).length;
				return { columns, size, line, columnWidth, numberWidth, hidden: total - placed };
			}
			columns.push([]);
			used = 0;
		}
		used += tall;
		columns[columns.length - 1].push(row);
	}
	return { columns, size, line, columnWidth, numberWidth, hidden: 0 };
}
