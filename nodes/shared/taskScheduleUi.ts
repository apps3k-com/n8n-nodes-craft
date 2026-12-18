import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';
import { months, weekdays } from './taskSchedule';

/** Use the same version 2 fields for a Space task and for each Daily Notes task. */
export function taskScheduleFields(
	update: boolean,
	show: IDisplayOptions['show'] = {},
): INodeProperties[] {
	const visible = { ...show, '@version': [2] };
	const repeating = { ...visible, repeatMode: ['fixed', 'flexible'] };
	const fixed = { ...visible, repeatMode: ['fixed'] };
	const fields: INodeProperties[] = [];
	const repeatModes = [
		{ name: update ? "Don't Change" : 'Do Not Repeat', value: '' },
		{
			name: 'Fixed Schedule',
			value: 'fixed',
			description: 'Continue on the original schedule even when you finish late',
		},
		{
			name: 'After Completion',
			value: 'flexible',
			description: 'Count the interval from the day you finish',
		},
		...(update
			? [
					{
						name: 'Stop Repeating',
						value: 'remove',
						description: 'Keep the task and remove its repeat schedule',
					},
				]
			: []),
	];
	if (update)
		fields.push({
			displayName: 'Clear Dates',
			name: 'clearDates',
			type: 'multiOptions',
			default: [],
			displayOptions: { show: visible },
			options: [
				{ name: 'Deadline Date', value: 'deadlineDate' },
				{ name: 'Schedule Date', value: 'scheduleDate' },
			],
			description:
				'Select dates to remove and leave their input fields blank. All other dates stay as they are.',
		});
	fields.push(
		{
			displayName: 'Repeat',
			name: 'repeatMode',
			type: 'options',
			noDataExpression: true,
			default: '',
			displayOptions: { show: visible },
			options: repeatModes,
			description: update
				? 'Choosing a new schedule replaces the current repeat settings, including the reminder'
				: 'Choose when the task should return after you complete it',
		},
		{
			displayName: 'Frequency',
			name: 'repeatFrequency',
			type: 'options',
			noDataExpression: true,
			default: 'weekly',
			options: [
				{ name: 'Daily', value: 'daily' },
				{ name: 'Weekly', value: 'weekly' },
				{ name: 'Monthly', value: 'monthly' },
				{ name: 'Yearly', value: 'yearly' },
			],
			displayOptions: { show: repeating },
		},
		{
			displayName: 'Repeat Every',
			name: 'repeatInterval',
			type: 'number',
			typeOptions: { minValue: 1, numberPrecision: 0 },
			default: 1,
			description: 'For every two weeks, choose Weekly and enter 2',
			displayOptions: { show: repeating },
		},
		{
			displayName: 'Weekdays',
			name: 'repeatWeekdays',
			type: 'multiOptions',
			default: [],
			options: weekdays.map((value) => ({ name: value[0].toUpperCase() + value.slice(1), value })),
			description: 'Leave blank to use the weekday of the scheduled date',
			displayOptions: { show: { ...fixed, repeatFrequency: ['weekly'] } },
		},
		{
			displayName: 'Months',
			name: 'repeatMonths',
			type: 'multiOptions',
			default: [],
			options: months.map((name, i) => ({ name, value: String(i + 1) })),
			description:
				'Select the months for this yearly schedule. Leave months and days blank to use the scheduled date.',
			displayOptions: { show: { ...fixed, repeatFrequency: ['yearly'] } },
		},
		{
			displayName: 'Days of the Month',
			name: 'repeatMonthDays',
			type: 'multiOptions',
			default: [],
			options: [
				{ name: 'Last Day', value: 'last' },
				...Array.from({ length: 31 }, (_, i) => ({ name: String(i + 1), value: String(i + 1) })),
			],
			description: 'Choose Last Day to include the end of shorter months too',
			displayOptions: { show: { ...fixed, repeatFrequency: ['monthly', 'yearly'] } },
		},
		{
			displayName: 'Skip Weekends',
			name: 'skipWeekends',
			type: 'boolean',
			default: false,
			description: 'Whether to skip Saturdays and Sundays',
			displayOptions: { show: { ...fixed, repeatFrequency: ['daily', 'monthly'] } },
		},
		{
			displayName: 'Repeat Reminder',
			name: 'repeatReminder',
			type: 'boolean',
			default: false,
			description: 'Whether Craft should remind you on each scheduled day',
			displayOptions: { show: repeating },
		},
		{
			displayName: 'Reminder Time',
			name: 'repeatTime',
			type: 'string',
			default: '09:00',
			placeholder: '09:00',
			description:
				'Enter a 24-hour time such as 09:00. Craft counts the minutes from midnight of the scheduled day.',
			displayOptions: { show: { ...repeating, repeatReminder: [true] } },
		},
	);
	return fields;
}
