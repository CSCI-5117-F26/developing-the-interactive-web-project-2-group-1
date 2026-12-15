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
