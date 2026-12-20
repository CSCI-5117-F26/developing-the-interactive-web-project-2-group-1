import '@fontsource/bodoni-moda/900.css';
import type { StoryStyle } from '#lib/story/types.ts';

export const vinyl: StoryStyle = {
	name: 'Vinyl',
	folder: '/story/vinyl/',
	layers: ['background-warm.jpg', 'setlist-box-warm.png'],
	// the record sticks out from behind the photos, so they don't go all the way to the right
	photoLayers: ['background-warm.jpg', 'setlist-box-short-warm.png', 'record-warm.png'],
	left: 100,
	right: 980,
	paper: '#211f1c',
	ink: '#fdeed6',
	accent: '#f3b878',
	titleFont: { family: '"Bodoni Moda"', weight: 900, leading: 1 },
	slant: 0,
	labelFont: { family: '"IBM Plex Mono"', weight: 700, upper: true },
	kicker: 'Live recordings',
	listTitle: 'Side A',
	slots: [
		[{ x: 465, y: 791, width: 718, height: 378, tilt: 0 }],
		[
			{ x: 278.5, y: 791, width: 345, height: 378, tilt: 0 },
			{ x: 651.5, y: 791, width: 345, height: 378, tilt: 0 }
		],
		[
			{ x: 311.5, y: 791, width: 411, height: 378, tilt: 0 },
			{ x: 684.5, y: 689.5, width: 279, height: 175, tilt: 0 },
			{ x: 684.5, y: 892.5, width: 279, height: 175, tilt: 0 }
		],
		[
			{ x: 278.5, y: 791, width: 345, height: 378, tilt: 0 },
			{ x: 651.5, y: 689.5, width: 345, height: 175, tilt: 0 },
			{ x: 558.5, y: 892.5, width: 159, height: 175, tilt: 0 },
			{ x: 745.5, y: 892.5, width: 159, height: 175, tilt: 0 }
		],
		[
			{ x: 246, y: 791, width: 280, height: 378, tilt: 0 },
			{ x: 509.5, y: 689.5, width: 191, height: 175, tilt: 0 },
			{ x: 728.5, y: 689.5, width: 191, height: 175, tilt: 0 },
			{ x: 509.5, y: 892.5, width: 191, height: 175, tilt: 0 },
			{ x: 728.5, y: 892.5, width: 191, height: 175, tilt: 0 }
		],
		[
			{ x: 216.5, y: 689.5, width: 221, height: 175, tilt: 0 },
			{ x: 465.5, y: 689.5, width: 221, height: 175, tilt: 0 },
			{ x: 713.5, y: 689.5, width: 221, height: 175, tilt: 0 },
			{ x: 216.5, y: 892.5, width: 221, height: 175, tilt: 0 },
			{ x: 465.5, y: 892.5, width: 221, height: 175, tilt: 0 },
			{ x: 713.5, y: 892.5, width: 221, height: 175, tilt: 0 }
		]
	]
};
