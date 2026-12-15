// draws the share image for a concert. it's the size of an Instagram story
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/permanent-marker/400.css';
import { formatConcertDate } from '#lib/dates.ts';
import { Typesetter, type Font } from '#lib/story/text.ts';
import type { StoryConcert, StorySet } from '#lib/story/types.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const LEFT = 96;
const RIGHT = WIDTH - 96;
// Instagram puts its own buttons over the top 250px or so, and the reply box over the
// bottom 320px, so everything stays between these
const TOP = 270;
const BOTTOM = 1600;
const COLUMN_GAP = 48;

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

// gives back null if the image is missing, so the text can still be drawn without it
export async function loadBackground() {
	const image = new Image();
	image.src = '/story/scrapbook/background-warm.jpg';
	try {
		await image.decode();
		return image;
	} catch {
		return null;
	}
}

export function drawStory(
	canvas: HTMLCanvasElement,
	concert: StoryConcert,
	background: HTMLImageElement | null
) {
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d')!;
	const type = new Typesetter(ctx);

	ctx.fillStyle = CARDBOARD;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	if (background) ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);

	type.draw('Field notes  /  Live archive', LEFT, TOP + 16, KICKER, 22, ACCENT);
	let y = drawArtist(ctx, type, concert.artist, TOP + 44);

	// venue on the left, date on the right
	y += 62;
	const date = formatConcertDate(concert.date);
	const dateWidth = type.draw(date, RIGHT, y, MONO, 26, INK, { align: 'right' });
	const room = RIGHT - LEFT - dateWidth - 40;
	for (const line of type.wrap(concert.venue + ' / ' + concert.city, MONO, 26, room)) {
		type.draw(line, LEFT, y, MONO, 26, INK);
		y += 34;
	}

	drawSetlist(type, concert.sets, y + 40);
}

// the artist's name in slanted marker with two pen lines under it. returns where it ends
function drawArtist(ctx: CanvasRenderingContext2D, type: Typesetter, name: string, top: number) {
	// the marker font only has Latin letters, so names in Japanese, Cyrillic etc. use a heavy font
	const font = /[^ -\u024f\u2000-\u206f]/.test(name) ? HEAVY : MARKER;
	// long names go onto 2 or 3 lines and get smaller instead of running off the side.
	// the 14 is room for the slant
	const { lines, size } = type.fit(name, font, RIGHT - LEFT - 14, 150);

	let y = top;
	let below = 0;
	lines.forEach((line, i) => {
		const ink = type.ink(line, font, size);
		// never let one line's tails touch the accents on the next one
		y += i === 0 ? ink.up : Math.max(size * font.leading!, below + ink.up + size * 0.06);
		below = ink.down;

		ctx.save();
		ctx.transform(1, 0, -0.07, 1, y * 0.07, 0);
		type.draw(line, LEFT, y, font, size, INK);
		ctx.restore();
	});

	const width = type.width(lines[lines.length - 1], font, size);
	y += below;
	ctx.strokeStyle = ACCENT;
	ctx.lineWidth = 5;
	ctx.lineCap = 'round';
	for (const [down, from, to] of [
		[12, 0.02, 0.9],
		[21, 0.04, 0.8]
	]) {
		ctx.beginPath();
		ctx.moveTo(LEFT + width * from, y + down + 3);
		ctx.quadraticCurveTo(LEFT + width * 0.45, y + down - 5, LEFT + width * to, y + down + 1);
		ctx.stroke();
	}
	return y + 24;
}

// one thing in the setlist: a set's label, or a song that can wrap onto more lines
type Row = { label: string; number: number; lines: string[]; height: number; gap: number };

type Layout = {
	columns: Row[][];
	size: number;
	columnWidth: number;
	numberWidth: number;
	hidden: number; // songs that didn't fit at all
};

function drawSetlist(type: Typesetter, sets: StorySet[], top: number) {
	if (sets.length === 0) {
		type.draw('No setlist saved for this show', LEFT, top + 34, INTER, 34, INK);
		return;
	}

	// biggest text in one column first, then two columns, getting smaller until it all fits
	const tries: [number, number][] = [];
	for (let size = 36; size >= 28; size -= 2) tries.push([1, size]);
	for (let size = 32; size >= 20; size -= 2) tries.push([2, size]);

	let layout: Layout | null = null;
	for (const [count, size] of tries) {
		layout = layOut(type, sets, top, BOTTOM, count, size);
		if (layout.hidden === 0) break;
	}
	// still too long at the smallest size, so leave a line at the bottom to say how many are missing
	if (layout!.hidden > 0) {
		layout = layOut(type, sets, top, BOTTOM - 20 * 1.35, 2, 20);
	}
	const { columns, size, columnWidth, numberWidth, hidden } = layout!;
	const lineHeight = size * 1.35;

	let y = top;
	columns.forEach((column, c) => {
		const x = LEFT + c * (columnWidth + COLUMN_GAP);
		y = top;
		column.forEach((row, r) => {
			if (r > 0) y += row.gap;
			if (row.label) {
				type.draw(row.label, x, y + size * 0.8, MARKER, size * 0.95, ACCENT);
			} else {
				// numbers line up on the right so 9 and 10 end in the same spot
				type.draw(String(row.number), x + numberWidth - size * 0.6, y + size, INTER, size, ACCENT, {
					align: 'right'
				});
				row.lines.forEach((line, l) => {
					type.draw(line, x + numberWidth, y + size + l * lineHeight, INTER, size, INK);
				});
			}
			y += row.height;
		});
	});

	if (hidden > 0) {
		const x = LEFT + (columns.length - 1) * (columnWidth + COLUMN_GAP);
		type.draw('+ ' + hidden + ' more', x + numberWidth, y + size, INTER, size, ACCENT);
	}
}

// works out where every row goes for one text size and number of columns
function layOut(
	type: Typesetter,
	sets: StorySet[],
	top: number,
	bottom: number,
	count: number,
	size: number
): Layout {
	const lineHeight = size * 1.35;
	const columnWidth = (RIGHT - LEFT - (count - 1) * COLUMN_GAP) / count;
	const total = sets.reduce((n, set) => n + set.songs.length, 0);
	const numberWidth = type.width(String(total), INTER, size) + size * 0.6;

	const rows: Row[] = [];
	let number = 1;
	for (const set of sets) {
		if (set.label) {
			rows.push({ label: set.label, number: 0, lines: [], height: lineHeight, gap: size * 0.7 });
		}
		for (const song of set.songs) {
			const lines = type.wrap(song, INTER, size, columnWidth - numberWidth);
			rows.push({ label: '', number: number++, lines, height: lines.length * lineHeight, gap: 0 });
		}
	}

	const columns: Row[][] = [[]];
	let used = 0;
	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		let need = (used > 0 ? row.gap : 0) + row.height;
		// don't leave a label at the bottom of a column without its first song
		if (row.label && rows[i + 1]) need += rows[i + 1].height;

		if (top + used + need > bottom) {
			if (columns.length === count) {
				const placed = rows.slice(0, i).filter((r) => !r.label).length;
				return { columns, size, columnWidth, numberWidth, hidden: total - placed };
			}
			columns.push([]);
			used = 0;
		}
		used += (used > 0 ? row.gap : 0) + row.height;
		columns[columns.length - 1].push(row);
	}
	return { columns, size, columnWidth, numberWidth, hidden: 0 };
}
