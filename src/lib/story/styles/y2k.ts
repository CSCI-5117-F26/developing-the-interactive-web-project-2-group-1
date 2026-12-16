import '@fontsource/archivo-black/400.css';
import type { StoryStyle } from '#lib/story/types.ts';

export const y2k: StoryStyle = {
	name: 'Y2K zine',
	folder: '/story/y2k/',
	layers: ['background-warm.jpg', 'setlist-box-warm.png'],
	photoLayers: ['background-warm.jpg', 'setlist-box-short-warm.png'],
	sticker: { file: 'save-the-night-warm.png', left: 760, top: 1445, bottom: 1535 },
	left: 88,
	right: 992,
	paper: '#2c1a25',
	ink: '#fff7f2',
	accent: '#f8c67b',
	titleFont: { family: '"Archivo Black"', weight: 400, upper: true, leading: 0.92 },
	slant: 0,
	// shiny metal letters
	titleGradient: [
		[0, '#ffffff'],
		[0.3, '#f0dff0'],
		[0.47, '#e8b269'],
		[0.53, '#a897c4'],
		[0.63, '#efe9ff'],
		[0.85, '#ffffff']
	],
	labelFont: { family: '"IBM Plex Mono"', weight: 700, upper: true },
	kicker: 'After hours',
	listTitle: 'The setlist',
	slots: [
		[{ x: 540, y: 790, width: 884, height: 364, tilt: -0.5 }],
		[
			{ x: 309.5, y: 790, width: 423, height: 364, tilt: -1 },
			{ x: 770.5, y: 790, width: 423, height: 364, tilt: 1.2 }
		],
		[
			{ x: 350, y: 790, width: 504, height: 364, tilt: -0.8 },
			{ x: 811, y: 689.5, width: 342, height: 163, tilt: 1.3 },
			{ x: 811, y: 890.5, width: 342, height: 163, tilt: -0.9 }
		],
		[
			{ x: 309.5, y: 790, width: 423, height: 364, tilt: -1 },
			{ x: 770.5, y: 689.5, width: 423, height: 163, tilt: 1.2 },
			{ x: 655.5, y: 890.5, width: 193, height: 163, tilt: -0.9 },
			{ x: 886.5, y: 890.5, width: 193, height: 163, tilt: 1 }
		],
		[
			{ x: 269, y: 790, width: 342, height: 364, tilt: -1 },
			{ x: 594.5, y: 689.5, width: 233, height: 163, tilt: 1.3 },
			{ x: 865.5, y: 689.5, width: 233, height: 163, tilt: -0.9 },
			{ x: 594.5, y: 890.5, width: 233, height: 163, tilt: 1 },
			{ x: 865.5, y: 890.5, width: 233, height: 163, tilt: -1.2 }
		],
		[
			{ x: 232.5, y: 689.5, width: 269, height: 163, tilt: -1 },
			{ x: 539.5, y: 689.5, width: 269, height: 163, tilt: 1.3 },
			{ x: 847.5, y: 689.5, width: 269, height: 163, tilt: -0.9 },
			{ x: 232.5, y: 890.5, width: 269, height: 163, tilt: 1 },
			{ x: 539.5, y: 890.5, width: 269, height: 163, tilt: -1.2 },
			{ x: 847.5, y: 890.5, width: 269, height: 163, tilt: 0.8 }
		]
	]
};
