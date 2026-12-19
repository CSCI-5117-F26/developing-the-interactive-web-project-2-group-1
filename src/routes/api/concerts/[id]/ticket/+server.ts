import { error } from '@sveltejs/kit';
import { deleteTicket } from '#lib/server/concerts.ts';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	const deleted = await deleteTicket(params.id, locals.user.id);
	if (!deleted) error(404, 'Ticket not found');

	return new Response(null, { status: 204 });
};
