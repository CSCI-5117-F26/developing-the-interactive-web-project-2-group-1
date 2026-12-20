import '@fontsource/bebas-neue/400.css';
import type { StoryStyle } from '#lib/story/types.ts';

export const film: StoryStyle = {
	name: 'Film strip',
	folder: '/story/film/',
	layers: ['background-warm.jpg'],
	photoLayers: ['background-warm.jpg'],
	left: 110,
	right: 970,
	paper: '#15130f',
	ink: '#f8e7ce',
	accent: '#f3b878',
	titleFont: { family: '"Bebas Neue"', weight: 400, upper: true, leading: 0.9 },
	slant: 0,
	labelFont: { family: '"IBM Plex Mono"', weight: 700, upper: true },
	kicker: '35 mm  /  Live negative',
	listTitle: 'Frame log',
	slots: [
		[{ x: 540, y: 782, width: 844, height: 356, tilt: 0 }],
		[
			{ x: 321, y: 782, width: 406, height: 356, tilt: 0 },
			{ x: 759, y: 782, width: 406, height: 356, tilt: 0 }
		],
		[
			{ x: 359.5, y: 782, width: 483, height: 356, tilt: 0 },
			{ x: 797.5, y: 680.5, width: 329, height: 153, tilt: 0 },
			{ x: 797.5, y: 883.5, width: 329, height: 153, tilt: 0 }
		],
		[
			{ x: 321, y: 782, width: 406, height: 356, tilt: 0 },
			{ x: 759, y: 680.5, width: 406, height: 153, tilt: 0 },
			{ x: 649.5, y: 883.5, width: 187, height: 153, tilt: 0 },
			{ x: 868.5, y: 883.5, width: 187, height: 153, tilt: 0 }
		],
		[
			{ x: 282, y: 782, width: 328, height: 356, tilt: 0 },
			{ x: 591, y: 680.5, width: 226, height: 153, tilt: 0 },
			{ x: 849, y: 680.5, width: 226, height: 153, tilt: 0 },
			{ x: 591, y: 883.5, width: 226, height: 153, tilt: 0 },
			{ x: 849, y: 883.5, width: 226, height: 153, tilt: 0 }
		],
		[
			{ x: 248, y: 680.5, width: 260, height: 153, tilt: 0 },
			{ x: 540, y: 680.5, width: 260, height: 153, tilt: 0 },
			{ x: 832, y: 680.5, width: 260, height: 153, tilt: 0 },
			{ x: 248, y: 883.5, width: 260, height: 153, tilt: 0 },
			{ x: 540, y: 883.5, width: 260, height: 153, tilt: 0 },
			{ x: 832, y: 883.5, width: 260, height: 153, tilt: 0 }
		]
	]
};
