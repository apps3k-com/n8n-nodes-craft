import type { IDataObject, IExecuteSingleFunctions } from 'n8n-workflow';
import { craftDate } from './craftDate';

type TaskInput = Record<string, unknown>;

export const weekdays = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
];
export const months = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];
const dates = { scheduleDate: 'Schedule Date', deadlineDate: 'Deadline Date' };

/** Read the same fields that the Daily Notes node stores on each task row. */
export function spaceTaskTiming(context: IExecuteSingleFunctions): TaskInput {
	const input: TaskInput = {};
	for (const name of [
		'state',
		'scheduleDate',
		'deadlineDate',
		'clearDates',
		'repeatMode',
		'repeatInterval',
		'repeatFrequency',
		'repeatReminder',
		'repeatTime',
		'repeatWeekdays',
		'repeatMonthDays',
		'repeatMonths',
		'skipWeekends',
	]) {
		input[name] = context.getNodeParameter(name, null);
	}
	return input;
}

/** Validate multi-select values supplied by the editor or an expression. */
function selections(value: unknown, label: string, allowed: readonly string[]): string[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value) || value.some((v) => !allowed.includes(v)))
		throw new Error(`Choose ${label} from the list.`);
	return [...new Set<string>(value)];
}

/** Omit a day list to use the date Craft derives from the schedule. */
function calendarDays(value: unknown): IDataObject {
	const picks = selections(value, 'days of the month', [
		...Array.from({ length: 31 }, (_, i) => String(i + 1)),
		'last',
	]);
	const days = picks.filter((d) => d !== 'last').map(Number);
	const result: IDataObject = {};
	if (days.length) result.days = days;
	if (picks.includes('last')) result.dynamicDays = [{ selector: 'last', type: 'day' }];
	return result;
}

/** Craft otherwise enables a morning reminder for new repeat rules. */
function reminder(input: TaskInput): IDataObject {
	if (input.repeatReminder !== true) return { enabled: false };
	const time = input.repeatTime ?? '09:00';
	if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
		throw new Error('Enter the reminder time as HH:MM using the 24-hour clock, for example 09:00.');
	const [hours, minutes] = time.split(':').map(Number);
	return { enabled: true, dateOffset: hours * 60 + minutes };
}

/** Only send the controls for the selected schedule, even if a saved node contains stale values. */
function repeatRule(input: TaskInput): IDataObject {
	const type = input.repeatMode;
	if (type !== 'fixed' && type !== 'flexible')
		throw new Error('Choose a fixed or flexible repeat schedule.');
	const frequency = input.repeatFrequency ?? 'weekly';
	if (
		typeof frequency !== 'string' ||
		!['daily', 'weekly', 'monthly', 'yearly'].includes(frequency)
	)
		throw new Error('Choose a repeat frequency from the list.');
	const interval = input.repeatInterval ?? 1;
	if (typeof interval !== 'number' || !Number.isSafeInteger(interval) || interval < 1)
		throw new Error('Repeat Every needs a whole number of 1 or more.');
	const rule: IDataObject = { type, frequency, interval, reminder: reminder(input) };
	if (type === 'flexible') return rule;
	if (frequency === 'weekly') {
		const days = selections(input.repeatWeekdays, 'weekdays', weekdays);
		if (days.length) rule.weekly = { days };
	}
	if (frequency === 'daily' || frequency === 'monthly') {
		const options = frequency === 'monthly' ? calendarDays(input.repeatMonthDays) : {};
		if (input.skipWeekends === true) options.skipWeekends = true;
		if (Object.keys(options).length) rule[frequency] = options;
	}
	if (frequency === 'yearly') {
		const selected = selections(
			input.repeatMonths,
			'months',
			months.map((_, i) => String(i + 1)),
		).map(Number);
		const days = calendarDays(input.repeatMonthDays);
		if (!selected.length && Object.keys(days).length)
			throw new Error('Choose at least one month for the selected days of the year.');
		if (selected.length) rule.yearly = { months: selected, ...days };
	}
	return rule;
}

/** Keep omitted values, explicit nulls and replacement rules distinct in Craft requests. */
export function taskTiming(input: TaskInput, update: boolean, version = 2): IDataObject {
	const info: IDataObject = {};
	const result: IDataObject = {};
	const state = input.state;
	if (state) {
		if (state !== 'todo' && state !== 'done' && state !== 'canceled')
			throw new Error('Task state must be To Do, Done, or Canceled.');
		info.state = state;
	}
	const clear =
		update && version === 2
			? selections(input.clearDates, 'dates to clear', Object.keys(dates))
			: [];
	for (const [name, label] of Object.entries(dates)) {
		const value = input[name];
		const date = typeof value === 'string' ? value.trim() : value;
		if (clear.includes(name)) {
			if (date)
				throw new Error(`To clear ${label}, leave its value empty or deselect it in Clear Dates.`);
			info[name] = null;
		} else if (date) info[name] = version === 1 ? String(value) : craftDate(date, label);
	}
	if (Object.keys(info).length) result.taskInfo = info;
	if (version === 2 && input.repeatMode) {
		result.repeat = update && input.repeatMode === 'remove' ? null : repeatRule(input);
	}
	return result;
}
