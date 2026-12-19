import type { DiscoverEvent } from '#lib/server/serpapi.ts';

const placeholderEvent: DiscoverEvent = {
	title: 'Calvin Harris',
	when: 'Sat, Dec 12, 8 PM',
	isoDate: '2026-12-12',
	venue: 'The Armory',
	link: 'https://concert-journal-eosin.vercel.app/concerts',
	ticketLink: null,
	ticketSource: null,
	image: null
};

export const placeholderEvents = [
	placeholderEvent,
	placeholderEvent,
	placeholderEvent,
	placeholderEvent,
	placeholderEvent
];
