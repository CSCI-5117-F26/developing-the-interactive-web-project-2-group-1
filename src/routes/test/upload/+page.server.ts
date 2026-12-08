import { redirect } from '@sveltejs/kit';
import { concerts, noSetlist } from '#lib/server/concerts.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/login');

	const list = await concerts.find({ userId: locals.user.id }).sort({ date: -1 }).toArray();

	return {
		concerts: list.map((c) => ({
			id: c._id.toString(),
			label: `${c.artist.name} at ${c.venue.name} (${c.date})`,
			photoCount: c.photos.length
		}))
	};
};

// Handles <form method="POST" action="?/createTestConcert"> on the page
export const actions: Actions = {
	createTestConcert: async ({ locals }) => {
		if (!locals.user) redirect(303, '/login');

		const now = new Date();
		await concerts.insertOne({
			userId: locals.user.id,
			artist: { name: 'Test Artist', mbid: null },
			venue: { name: 'Test Venue', city: 'Minneapolis', setlistfmId: null },
			date: now.toISOString().slice(0, 10),
			ticketImageKey: null,
			photos: [],
			setlist: noSetlist(),
			createdAt: now,
			updatedAt: now
		});
	}
};
