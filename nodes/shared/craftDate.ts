/** Validate date-only values without converting relative dates to the n8n server timezone. */
export function craftDate(value: unknown, label: string): string {
	const date = typeof value === 'string' ? value.trim() : '';
	if (['today', 'tomorrow', 'yesterday'].includes(date)) return date;
	if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
		const parsed = new Date(date + 'T00:00:00Z');
		if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date)
			return date;
	}
	throw new Error(`${label} must be a valid date. Enter YYYY-MM-DD, today, tomorrow or yesterday.`);
}

/** Leave mixed relative and absolute comparisons to the space's own calendar. */
export function dateOrderReversed(from: string, through: string): boolean {
	const days = ['yesterday', 'today', 'tomorrow'];
	if (days.includes(from) || days.includes(through))
		return (
			days.includes(from) && days.includes(through) && days.indexOf(from) > days.indexOf(through)
		);
	return from > through;
}
