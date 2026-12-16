import type { Font } from '#lib/story/text.ts';

// what the share image needs to know about a concert
export type StoryConcert = {
	artist: string;
	venue: string;
	city: string;
	date: string; // YYYY-MM-DD
	sets: StorySet[]; // empty if there's no setlist
};

export type StorySet = {
	label: string; // like "ENCORE", blank for the main set
	songs: string[];
};

// one look for the share image. all the art is the full 1080 x 1920, already in the right spot
export type StoryStyle = {
	name: string;
	folder: string;
	// stacked in order, behind the photos and text
	layers: string[];
	// used instead when there are photos, since the setlist gets less room
	photoLayers: string[];
	// goes on last, but only if no songs are in that spot
	sticker?: { file: string; left: number; top: number; bottom: number };
	// the sides of the text
	left: number;
	right: number;
	// shows up if the background image doesn't load
	paper: string;
	ink: string;
	accent: string;
	// the artist's name. slant leans it to the right
	titleFont: Font;
	slant: number;
	// a second copy of the name in this color, a bit off to the side
	titleShadow?: string;
	// used instead of ink for the name. 0 is the top of the letters and 1 is the bottom
	titleGradient?: [number, string][];
	// makes the user's photos only these two colors
	photoInks?: { dark: string; light: string };
	labelFont: Font;
	kicker: string;
	listTitle: string;
	// where the photos go for 1 photo, 2 photos and so on
	slots: Slot[][];
};

// a hole in a frames image: its middle, its size, and how many degrees it's tilted
export type Slot = { x: number; y: number; width: number; height: number; tilt: number };
