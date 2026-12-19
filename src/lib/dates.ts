const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatConcertDate(date: string) {
	const parts = date.split('-');
	const year = Number(parts[0]);
	const month = Number(parts[1]);
	const day = Number(parts[2]);

	const weekday = new Date(year, month - 1, day).getDay();

	return DAYS[weekday] + ' · ' + MONTHS[month - 1] + ' ' + day + ', ' + year;
}
