import '@fontsource/permanent-marker/400.css';
import type { Font } from '#lib/story/text.ts';
import type { StoryStyle } from '#lib/story/types.ts';

const MARKER: Font = { family: '"Permanent Marker"', weight: 400, leading: 0.98 };

export const scrapbook: StoryStyle = {
	name: 'Scrapbook',
	folder: '/story/scrapbook/',
	layers: [
		'background-warm.jpg',
		'title-paper-warm.png',
		'setlist-paper-warm.png',
		'tape-warm.png',
		'underline-warm.png'
	],
	photoLayers: [
		'background-warm.jpg',
		'title-paper-warm.png',
		'setlist-paper-short-warm.png',
		'tape-warm.png',
		'underline-warm.png'
	],
	// the "I was there!" ring
	sticker: { file: 'i-was-there-warm.png', left: 750, top: 1360, bottom: 1520 },
	left: 96,
	right: 984,
	paper: '#d8c19d',
	ink: '#33281f',
	accent: '#a5371f',
	titleFont: MARKER,
	slant: 0.07,
	labelFont: MARKER,
	kicker: 'Field notes  /  Live archive',
	listTitle: 'The setlist',
	// the frames overlap a bit, and the first photo's frame is on top
	slots: [
		[{ x: 539, y: 785, width: 552, height: 346, tilt: -2.5 }],
		[
			{ x: 289, y: 779, width: 468, height: 330, tilt: -3 },
			{ x: 789, y: 781, width: 468, height: 330, tilt: 2.5 }
		],
		[
			{ x: 540, y: 779, width: 396, height: 346, tilt: -1.5 },
			{ x: 205, y: 783, width: 318, height: 286, tilt: -5 },
			{ x: 875, y: 787, width: 318, height: 286, tilt: 4.5 }
		],
		[
			{ x: 177, y: 771, width: 272, height: 298, tilt: -4.5 },
			{ x: 423, y: 793, width: 272, height: 298, tilt: 3 },
			{ x: 661, y: 773, width: 272, height: 298, tilt: -2.5 },
			{ x: 905, y: 789, width: 272, height: 298, tilt: 4.5 }
		],
		[
			{ x: 540, y: 779, width: 356, height: 346, tilt: -1.5 },
			{ x: 208, y: 688, width: 318, height: 171, tilt: -4 },
			{ x: 872, y: 690, width: 318, height: 171, tilt: 3.5 },
			{ x: 200, y: 886, width: 318, height: 171, tilt: 3 },
			{ x: 880, y: 884, width: 318, height: 171, tilt: -3.5 }
		],
		[
			{ x: 163, y: 779, width: 236, height: 338, tilt: -3 },
			{ x: 917, y: 779, width: 236, height: 338, tilt: 3 },
			{ x: 412, y: 688, width: 268, height: 171, tilt: 3 },
			{ x: 670, y: 690, width: 268, height: 171, tilt: -3 },
			{ x: 408, y: 884, width: 268, height: 171, tilt: -2.5 },
			{ x: 672, y: 886, width: 268, height: 171, tilt: 2.5 }
		]
	]
};
