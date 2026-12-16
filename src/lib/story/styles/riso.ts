import '@fontsource/anton/400.css';
import type { StoryStyle } from '#lib/story/types.ts';

export const riso: StoryStyle = {
	name: 'Riso poster',
	folder: '/story/riso/',
	layers: ['background-warm.jpg'],
	photoLayers: ['background-warm.jpg'],
	left: 78,
	right: 1002,
	paper: '#f2d7a5',
	ink: '#23222b',
	accent: '#a02622',
	titleFont: { family: '"Anton"', weight: 400, upper: true, leading: 1.06 },
	slant: 0,
	// looks like the orange ink got printed a little off
	titleShadow: '#f35135cc',
	// photos look printed with just these two inks
	photoInks: { dark: '#131318', light: '#f9ab9c' },
	labelFont: { family: '"IBM Plex Mono"', weight: 700, upper: true },
	kicker: 'Live in concert  /  Show print',
	listTitle: 'Setlist',
	slots: [
		[{ x: 540, y: 791, width: 912, height: 378, tilt: 0 }],
		[
			{ x: 305, y: 791, width: 442, height: 378, tilt: 0 },
			{ x: 775, y: 791, width: 442, height: 378, tilt: 0 }
		],
		[
			{ x: 346, y: 791, width: 524, height: 378, tilt: 0 },
			{ x: 816, y: 689.5, width: 360, height: 175, tilt: 0 },
			{ x: 816, y: 892.5, width: 360, height: 175, tilt: 0 }
		],
		[
			{ x: 305, y: 791, width: 442, height: 378, tilt: 0 },
			{ x: 775, y: 689.5, width: 442, height: 175, tilt: 0 },
			{ x: 657.5, y: 892.5, width: 207, height: 175, tilt: 0 },
			{ x: 892.5, y: 892.5, width: 207, height: 175, tilt: 0 }
		],
		[
			{ x: 263, y: 791, width: 358, height: 378, tilt: 0 },
			{ x: 594.5, y: 689.5, width: 249, height: 175, tilt: 0 },
			{ x: 871.5, y: 689.5, width: 249, height: 175, tilt: 0 },
			{ x: 594.5, y: 892.5, width: 249, height: 175, tilt: 0 },
			{ x: 871.5, y: 892.5, width: 249, height: 175, tilt: 0 }
		],
		[
			{ x: 226.5, y: 689.5, width: 285, height: 175, tilt: 0 },
			{ x: 539.5, y: 689.5, width: 285, height: 175, tilt: 0 },
			{ x: 853.5, y: 689.5, width: 285, height: 175, tilt: 0 },
			{ x: 226.5, y: 892.5, width: 285, height: 175, tilt: 0 },
			{ x: 539.5, y: 892.5, width: 285, height: 175, tilt: 0 },
			{ x: 853.5, y: 892.5, width: 285, height: 175, tilt: 0 }
		]
	]
};
