// draws the share image for a concert. it's always 1080 x 1920, the size of an Instagram story.
// all the art is images, only the text and the user's photos are added here
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/permanent-marker/400.css';
import { formatConcertDate } from '#lib/dates.ts';
import type { StoryArt } from '#lib/story/art.ts';
import { drawPhotos } from '#lib/story/photos.ts';
import { Typesetter, type Font } from '#lib/story/text.ts';
import type { StoryConcert, StorySet } from '#lib/story/types.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const LEFT = 96;
const RIGHT = WIDTH - 96;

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
// the "I was there!" ring
const RING = { left: 750, top: 1360, bottom: 1520 };

const INK = '#33281f';
const ACCENT = '#a5371f';
// shows up if the background image doesn't load
const CARDBOARD = '#d8c19d';

const MARKER: Font = { family: '"Permanent Marker"', weight: 400, leading: 0.98 };
const MONO: Font = { family: '"IBM Plex Mono"', weight: 700, upper: true };
const KICKER: Font = { family: '"IBM Plex Mono"', weight: 600, spacing: 0.1, upper: true };
const INTER: Font = { family: '"Inter Variable"', weight: 500 };
const HEAVY: Font = { family: '"Inter Variable"', weight: 900, leading: 1.08 };

// a canvas won't wait for fonts by itself, so call this before drawing. the fonts are split up
// by alphabet, so pass the concert to get the files with the letters it uses
export async function loadStoryFonts(concert: StoryConcert) {
	const text = 'AZaz09' + JSON.stringify(concert) + JSON.stringify(concert).toUpperCase();
	await Promise.all(
		[MARKER, MONO, KICKER, INTER, HEAVY].map((font) =>
			document.fonts.load(font.weight + ' 40px ' + font.family, text)
		)
	);
}

export function drawStory(
	canvas: HTMLCanvasElement,
	concert: StoryConcert,
	art: StoryArt,
	photos: HTMLImageElement[]
) {
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d')!;
	const type = new Typesetter(ctx);

	ctx.fillStyle = CARDBOARD;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	const layer = (image: HTMLImageElement | null) => {
		if (image) ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
	};
	layer(art.background);
	layer(art.titlePaper);
	layer(photos.length > 0 ? art.setlistPaperShort : art.setlistPaper);
	layer(art.tape);
	layer(art.underline);
	if (photos.length > 0) drawPhotos(ctx, photos);
	// only one photo has a frame so far
	if (photos.length === 1) layer(art.frames1);

	type.draw('Field notes  /  Live archive', LEFT, KICKER_Y, KICKER, 22, ACCENT);
	drawArtist(ctx, type, concert.artist);
	drawPlaceAndDate(type, concert);
	drawSetlist(type, concert.sets, photos.length > 0 ? SHORT_LIST : TALL_LIST);

	// the ring only goes on if no songs are in the way
	const covered = type.boxes.some(
		(box) => box.r > RING.left && box.b > RING.top && box.t < RING.bottom
	);
	if (!covered) layer(art.iWasThere);
}

// the artist's name in slanted marker, sitting right above the underline
function drawArtist(ctx: CanvasRenderingContext2D, type: Typesetter, name: string) {
	// the marker font only has Latin letters, so names in Japanese, Cyrillic etc. use a heavy font
	const font = /[^ -\u024f\u2000-\u206f]/.test(name) ? HEAVY : MARKER;
	// long names go onto 2 or 3 lines and get smaller instead of running off the side.
	// the 14 is room for the slant
	const { lines, size: widest } = type.fit(name, font, RIGHT - LEFT - 14, 170);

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

	// shrink it if it's too tall for the space above the underline
	const size = Math.min(1, (NAME_BOTTOM - NAME_TOP) / measure(widest).height) * widest;
	const { ys, height } = measure(size);
	lines.forEach((line, i) => {
		const y = NAME_BOTTOM - height + ys[i];
		ctx.save();
		ctx.transform(1, 0, -0.07, 1, y * 0.07, 0);
		type.draw(line, LEFT, y, font, size, INK);
		ctx.restore();
	});
}

// venue on the left, date on the right
function drawPlaceAndDate(type: Typesetter, concert: StoryConcert) {
	const date = formatConcertDate(concert.date);
	const dateWidth = type.draw(date, RIGHT, PLACE_Y, MONO, 26, INK, { align: 'right' });
	const room = RIGHT - LEFT - dateWidth - 40;

	// there's only space for two lines on the paper
	const place = concert.venue + ' / ' + concert.city;
	let size = 26;
	while (size > 14 && type.wrap(place, MONO, size, room).length > 2) size--;
	type.wrap(place, MONO, size, room).forEach((line, i) => {
		type.draw(line, LEFT, PLACE_Y + i * 32, MONO, size, INK);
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

function drawSetlist(type: Typesetter, sets: StorySet[], spot: ListSpot) {
	type.draw('The setlist', LEFT, spot.titleY, MARKER, 36, ACCENT);
	if (sets.length === 0) {
		type.draw('No setlist saved for this show', LEFT, spot.firstSongY, INTER, 32, INK);
		return;
	}

	const total = sets.reduce((n, set) => n + set.songs.length, 0);
	const count = total + (total === 1 ? ' song' : ' songs');
	type.draw(count, RIGHT, spot.titleY, MONO, 22, ACCENT, { align: 'right' });

	const { columns, size, line, columnWidth, numberWidth, hidden } = pickLayout(type, sets, spot);
	columns.forEach((column, c) => {
		const x = LEFT + c * (columnWidth + COLUMN_GAP);
		let y = spot.firstSongY;
		for (const row of column) {
			if (row.label) {
				type.draw(row.label, x, y, MARKER, size * 0.95, ACCENT);
			} else {
				// numbers line up on the right so 9 and 10 end in the same spot
				type.draw(String(row.number), x + numberWidth - size * 0.6, y, INTER, size, ACCENT, {
					align: 'right'
				});
			}
			for (const text of row.lines) {
				type.draw(text, x + numberWidth, y, INTER, size, INK);
				y += line;
			}
			if (row.label) y += line;
		}
		if (hidden > 0 && c === columns.length - 1) {
			type.draw('+ ' + hidden + ' more', x + numberWidth, y, INTER, size, ACCENT);
		}
	});
}

// biggest text that fits: one column, then two, then two or three with the lines closer together
function pickLayout(type: Typesetter, sets: StorySet[], spot: ListSpot): Layout {
	for (const [columns, size] of [
		[1, 34],
		[1, 30],
		[2, 32],
		[2, 28],
		[2, 24]
	]) {
		const layout = layOut(type, sets, columns, size, LINE, spot.lines);
		if (layout.hidden === 0) return layout;
	}
	for (const [columns, size] of [
		[2, 21],
		[3, 19]
	]) {
		const layout = layOut(type, sets, columns, size, TIGHT_LINE, spot.tightLines);
		if (layout.hidden === 0) return layout;
	}
	// still too long, so leave a line at the bottom to say how many are missing
	return layOut(type, sets, 3, 19, TIGHT_LINE, spot.tightLines - 1);
}

// works out which rows go in which column, with room for maxLines in each one
function layOut(
	type: Typesetter,
	sets: StorySet[],
	count: number,
	size: number,
	line: number,
	maxLines: number
): Layout {
	const columnWidth = (RIGHT - LEFT - (count - 1) * COLUMN_GAP) / count;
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
