import '@fontsource/barlow-condensed/900.css';
import type { StoryStyle } from '#lib/story/types.ts';

export const ticket: StoryStyle = {
	name: 'Ticket stub',
	folder: '/story/ticket/',
	// the whole ticket is in the background
	layers: ['background-warm.jpg'],
	photoLayers: ['background-warm.jpg'],
	left: 108,
	right: 972,
	paper: '#fdc794',
	ink: '#2f201a',
	accent: '#a02f1d',
	titleFont: { family: '"Barlow Condensed"', weight: 900, upper: true, leading: 0.86 },
	slant: 0,
	labelFont: { family: '"IBM Plex Mono"', weight: 700, upper: true },
	kicker: 'General admission  /  Live music',
	listTitle: 'Setlist',
	slots: [
		[{ x: 540, y: 791, width: 850, height: 376, tilt: 0 }],
		[
			{ x: 320, y: 791, width: 410, height: 376, tilt: 0 },
			{ x: 760, y: 791, width: 410, height: 376, tilt: 0 }
		],
		[
			{ x: 358, y: 791, width: 486, height: 376, tilt: 0 },
			{ x: 798, y: 689.5, width: 334, height: 173, tilt: 0 },
			{ x: 798, y: 892.5, width: 334, height: 173, tilt: 0 }
		],
		[
			{ x: 320, y: 791, width: 410, height: 376, tilt: 0 },
			{ x: 760, y: 689.5, width: 410, height: 173, tilt: 0 },
			{ x: 650, y: 892.5, width: 190, height: 173, tilt: 0 },
			{ x: 870, y: 892.5, width: 190, height: 173, tilt: 0 }
		],
		[
			{ x: 278, y: 791, width: 326, height: 376, tilt: 0 },
			{ x: 587, y: 689.5, width: 232, height: 173, tilt: 0 },
			{ x: 849, y: 689.5, width: 232, height: 173, tilt: 0 },
			{ x: 587, y: 892.5, width: 232, height: 173, tilt: 0 },
			{ x: 849, y: 892.5, width: 232, height: 173, tilt: 0 }
		],
		[
			{ x: 246.5, y: 689.5, width: 263, height: 173, tilt: 0 },
			{ x: 539.5, y: 689.5, width: 263, height: 173, tilt: 0 },
			{ x: 833.5, y: 689.5, width: 263, height: 173, tilt: 0 },
			{ x: 246.5, y: 892.5, width: 263, height: 173, tilt: 0 },
			{ x: 539.5, y: 892.5, width: 263, height: 173, tilt: 0 },
			{ x: 833.5, y: 892.5, width: 263, height: 173, tilt: 0 }
		]
	]
};
