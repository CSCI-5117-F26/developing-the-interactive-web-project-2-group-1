// draws the share image for a concert. it's the size of an Instagram story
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

const ANTON: Font = { family: 'Anton', weight: 400, leading: 1.05 };
const INTER: Font = { family: '"Inter Variable"', weight: 600 };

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
	const type = new Typesetter(ctx);

	ctx.fillStyle = '#1b1220';
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	let y = TOP + 36;
	type.draw(formatConcertDate(concert.date), LEFT, y, INTER, 36, '#ff4d6d');

	// long band names go onto 2 or 3 lines and get smaller instead of running off the side
	const artist = type.fit(concert.artist, ANTON, RIGHT - LEFT, 150);
	y += 24;
	for (const line of artist.lines) {
		y += artist.size * ANTON.leading!;
		type.draw(line, LEFT, y, ANTON, artist.size, '#ffffff');
	}

	y += 70;
	for (const line of type.wrap(concert.venue + ' · ' + concert.city, INTER, 40, RIGHT - LEFT)) {
		type.draw(line, LEFT, y, INTER, 40, '#c9bfd0');
		y += 52;
	}

	drawSetlist(type, concert.sets, y + 50);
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

const LABEL: Font = { family: '"Inter Variable"', weight: 700, spacing: 0.08, upper: true };

function drawSetlist(type: Typesetter, sets: StorySet[], top: number) {
	if (sets.length === 0) {
		type.draw('No setlist saved for this show', LEFT, top + 34, INTER, 34, '#c9bfd0');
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
				type.draw(row.label, x, y + size * 0.8, LABEL, size * 0.72, '#ff4d6d');
			} else {
				// numbers line up on the right so 9 and 10 end in the same spot
				type.draw(
					String(row.number),
					x + numberWidth - size * 0.6,
					y + size,
					INTER,
					size,
					'#8d7f96',
					{
						align: 'right'
					}
				);
				row.lines.forEach((line, l) => {
					type.draw(line, x + numberWidth, y + size + l * lineHeight, INTER, size, '#ffffff');
				});
			}
			y += row.height;
		});
	});

	if (hidden > 0) {
		const x = LEFT + (columns.length - 1) * (columnWidth + COLUMN_GAP);
		type.draw('+ ' + hidden + ' more', x + numberWidth, y + size, INTER, size, '#8d7f96');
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
