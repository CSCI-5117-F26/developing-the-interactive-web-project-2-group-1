// measuring, wrapping and drawing text on the share image canvas

export interface Font {
	family: string;
	weight: number;
	// letter spacing in em. we space letters ourselves since older Safari can't do it on a canvas
	spacing?: number;
	upper?: boolean;
	// distance between lines, in em
	leading?: number;
}

// where a piece of text ended up
export interface TextBox {
	text: string;
	l: number;
	r: number;
	t: number;
	b: number;
}

// splits into whole letters, so emoji and accents don't get cut in half
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter() : null;
const letters = (s: string) =>
	segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : [...s];

export class Typesetter {
	// all the real text we've drawn, so we can check nothing overlaps. decoration isn't in here
	boxes: TextBox[] = [];
	private widths = new Map<string, number>();

	constructor(private g: CanvasRenderingContext2D) {}

	private css = (f: Font, size: number) => `${f.weight} ${size}px ${f.family}`;

	// width at 100px. we scale from this so each piece of text only gets measured once
	private at100(text: string, f: Font): number {
		const key = `${f.weight}|${f.family}|${f.spacing ? 1 : 0}|${text}`;
		let w = this.widths.get(key);
		if (w === undefined) {
			this.g.font = this.css(f, 100);
			w = f.spacing
				? letters(text).reduce((sum, c) => sum + this.g.measureText(c).width, 0)
				: this.g.measureText(text).width;
			this.widths.set(key, w);
		}
		return w;
	}

	private cased = (text: string, f: Font) => (f.upper ? text.toUpperCase() : text);

	width(text: string, f: Font, size: number): number {
		const t = this.cased(text, f);
		return (this.at100(t, f) * size) / 100 + (f.spacing ? f.spacing * size * letters(t).length : 0);
	}

	// how far the letters really go above and below the baseline
	ink(text: string, f: Font, size: number) {
		this.g.font = this.css(f, 100);
		const m = this.g.measureText(this.cased(text, f));
		return {
			up: (m.actualBoundingBoxAscent * size) / 100,
			down: (m.actualBoundingBoxDescent * size) / 100
		};
	}

	draw(
		text: string,
		x: number,
		y: number,
		f: Font,
		size: number,
		fill: string | CanvasGradient,
		opts: { align?: 'left' | 'right' | 'center'; deco?: boolean } = {}
	): number {
		const g = this.g;
		const t = this.cased(text, f);
		const w = this.width(text, f, size);
		if (opts.align === 'right') x -= w;
		if (opts.align === 'center') x -= w / 2;
		// measure first, since measuring changes the canvas font
		const steps = f.spacing
			? letters(t).map((c) => ({ c, w: (this.at100(c, f) * size) / 100 + f.spacing! * size }))
			: [];
		const ink = opts.deco ? null : this.ink(text, f, size);
		g.font = this.css(f, size);
		g.fillStyle = fill;
		g.textAlign = 'left';
		g.textBaseline = 'alphabetic';
		if (f.spacing) {
			let cx = x;
			for (const step of steps) {
				g.fillText(step.c, cx, y);
				cx += step.w;
			}
		} else g.fillText(t, x, y);
		if (ink && t.trim()) {
			this.boxes.push({ text: t, l: x, r: x + w, t: y - ink.up, b: y + ink.down });
		}
		return w;
	}

	// wraps to maxWidth. tail is extra room to leave after the last word, for anything drawn after it
	wrap(text: string, f: Font, size: number, maxWidth: number, tail = 0): string[] {
		const words: string[] = [];
		for (const word of text.trim().split(/\s+/)) {
			if (this.width(word, f, size) <= maxWidth) words.push(word);
			else {
				// one word that's too wide (or Japanese, which has no spaces) gets split by letter
				let part = '';
				for (const c of letters(word)) {
					if (part && this.width(part + c, f, size) > maxWidth) {
						words.push(part);
						part = '';
					}
					part += c;
				}
				words.push(part);
			}
		}
		const lines: string[] = [];
		let line = '';
		words.forEach((word, i) => {
			const next = line ? `${line} ${word}` : word;
			const room = i === words.length - 1 ? maxWidth - tail : maxWidth;
			if (line && this.width(next, f, size) > room) {
				lines.push(line);
				line = word;
			} else line = next;
		});
		lines.push(line);
		return lines;
	}

	// splits into exactly n lines of about the same length, or null if there aren't enough words
	private balance(text: string, f: Font, n: number): string[] | null {
		const words = text.trim().split(/\s+/);
		if (words.length < n) return null;
		let best: string[] | null = null;
		let bestW = Infinity;
		const walk = (from: number, left: number, lines: string[], widest: number) => {
			if (widest >= bestW) return;
			if (left === 1) {
				const last = words.slice(from).join(' ');
				const w = Math.max(widest, this.width(last, f, 100));
				if (w < bestW) {
					bestW = w;
					best = [...lines, last];
				}
				return;
			}
			for (let to = from + 1; to <= words.length - left + 1; to++) {
				const line = words.slice(from, to).join(' ');
				walk(to, left - 1, [...lines, line], Math.max(widest, this.width(line, f, 100)));
			}
		};
		walk(0, n, [], 0);
		return best;
	}

	// big text that always fits. one line if it can stay big, otherwise two or three
	fit(text: string, f: Font, maxWidth: number, maxSize: number, maxLines = 3) {
		let best = { lines: [text.trim()], size: 0, score: -1 };
		for (let n = 1; n <= maxLines; n++) {
			const lines = this.balance(text, f, n);
			if (!lines) break;
			const widest = Math.max(...lines.map((l) => this.width(l, f, 100)), 1);
			const size = Math.min(maxSize / [1, 1.2, 1.55][n - 1], (maxWidth / widest) * 100);
			const score = size * [1, 0.62, 0.5][n - 1];
			if (score > best.score) best = { lines, size, score };
		}
		return { lines: best.lines, size: best.size };
	}
}
