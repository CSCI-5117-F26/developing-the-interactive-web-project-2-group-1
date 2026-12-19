import type { DiscoverEvent } from '#lib/server/serpapi.ts';

const sampleEvent: DiscoverEvent = {
	title: 'Calvin Harris',
	when: 'Sat, Dec 12, 8 PM',
	isoDate: '2026-12-12',
	venue: 'The Armory',
	link: 'https://www.google.com/search?q=concerts+in+minneapolis',
	ticketLink: null,
	ticketSource: null,
	image: null
};

export const sampleEvents = [sampleEvent, sampleEvent, sampleEvent, sampleEvent, sampleEvent];
