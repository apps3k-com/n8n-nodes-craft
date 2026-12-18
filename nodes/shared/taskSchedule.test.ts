/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, expect, it } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type { IDataObject, IExecuteSingleFunctions, INode, INodeProperties } from 'n8n-workflow';
import { taskAddPreSend, taskUpdatePreSend } from '../CraftDocuments/resources/task/organization';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';

const space = new CraftDocuments().description;
const daily = new CraftDailyNotes().description;
const weekly = {
	repeatMode: 'fixed',
	repeatFrequency: 'weekly',
	repeatInterval: 2,
	repeatWeekdays: ['wednesday', 'friday'],
};
const fixed = {
	type: 'fixed',
	frequency: 'weekly',
	interval: 2,
	weekly: { days: ['wednesday', 'friday'] },
	reminder: { enabled: false },
};
const flexible = {
	type: 'flexible',
	frequency: 'weekly',
	interval: 2,
	reminder: { enabled: false },
};

function execution(p: IDataObject, version = 2) {
	return {
		getNodeParameter: (name: string, fallback: unknown) => p[name] ?? fallback,
		getNode: () => ({ typeVersion: version }),
	} as unknown as IExecuteSingleFunctions;
}
async function request(which: 'add' | 'update', p: IDataObject) {
	const hook = which === 'update' ? taskUpdatePreSend : taskAddPreSend;
	const r = await hook.call(execution({ taskId: 'a', markdown: 'Review', ...p }), {
		url: '/tasks',
	});
	return (r.body as IDataObject)[which === 'add' ? 'tasks' : 'tasksToUpdate'];
}
function field(name: string) {
	return daily.properties.find((p) => p.name === name)!;
}
async function batch(name: string, rows: IDataObject[], v = 2) {
	const hook = field(name).routing?.send?.preSend?.[0];
	if (!hook) throw new Error('Missing Daily Notes request builder');
	return (await hook.call(execution({ [name]: { taskValues: rows } }, v), { url: '/tasks' })).body;
}
describe('Space task schedules', () => {
	it('attaches a two-week pattern to the task and leaves reminders off by default', async () => {
		expect(await request('add', { ...weekly, scheduleDate: 'tomorrow' })).toEqual([
			{
				markdown: 'Review',
				location: { type: 'inbox' },
				taskInfo: { scheduleDate: 'tomorrow' },
				repeat: fixed,
			},
		]);
	});
	it('drops stale day choices when switching to completion-based intervals', async () => {
		expect(await request('update', { ...weekly, repeatMode: 'flexible' })).toEqual([
			{ id: 'a', markdown: 'Review', repeat: flexible },
		]);
	});
	it('keeps task metadata and repeat rules when a text-only edit is made', async () => {
		expect(
			await request('update', {
				repeatMode: '',
				repeatFrequency: 'weekly',
				repeatInterval: 0,
				repeatReminder: true,
			}),
		).toEqual([{ id: 'a', markdown: 'Review' }]);
	});
	it('clears only what was explicitly requested', async () => {
		expect(
			await request('update', {
				repeatMode: 'remove',
				clearDates: ['scheduleDate'],
				deadlineDate: '2028-02-29',
			}),
		).toEqual([
			{
				id: 'a',
				markdown: 'Review',
				taskInfo: { scheduleDate: null, deadlineDate: '2028-02-29' },
				repeat: null,
			},
		]);
	});
	it.each([
		[{ repeatFrequency: 'daily', skipWeekends: true }, { daily: { skipWeekends: true } }],
		[
			{ repeatFrequency: 'monthly', repeatMonthDays: ['1', 'last'], skipWeekends: true },
			{
				monthly: {
					days: [1],
					dynamicDays: [{ selector: 'last', type: 'day' }],
					skipWeekends: true,
				},
			},
		],
		[
			{ repeatFrequency: 'yearly', repeatMonths: ['1', '10'], repeatMonthDays: ['15'] },
			{ yearly: { months: [1, 10], days: [15] } },
		],
		[{ repeatFrequency: 'weekly', repeatWeekdays: [] }, {}],
	])('sends only applicable frequency details (%#)', async (input, extra) => {
		const p = { ...weekly, ...input, repeatReminder: true, repeatTime: '07:05' };
		expect(await request('add', p)).toEqual([
			{
				markdown: 'Review',
				location: { type: 'inbox' },
				repeat: {
					type: 'fixed',
					frequency: p.repeatFrequency,
					interval: 2,
					reminder: { enabled: true, dateOffset: 425 },
					...extra,
				},
			},
		]);
	});
	it.each([
		[{ repeatInterval: 0 }, /interval|repeat every/i],
		[{ repeatInterval: 2.1 }, /interval|repeat every/i],
		[{ repeatMode: 'bad' }, /repeat/i],
		[{ repeatFrequency: 'hourly' }, /frequency/i],
		[{ repeatWeekdays: ['fri'] }, /weekday/i],
		[{ repeatWeekdays: 'monday' }, /weekday/i],
		[{ repeatReminder: true, repeatTime: '25:70' }, /HH:MM/i],
		[{ repeatFrequency: 'monthly', repeatMonthDays: ['0'] }, /day/i],
		[{ repeatFrequency: 'yearly', repeatMonths: ['13'] }, /month/i],
		[{ scheduleDate: '2027-02-29' }, /schedule date/i],
		[{ deadlineDate: '31.02.2027' }, /deadline date/i],
		[{ clearDates: ['scheduleDate'], scheduleDate: 'tomorrow' }, /clear/i],
		[{ clearDates: ['date'] }, /clear/i],
	] as const)('rejects invalid input without sending a change (%#)', async (params, error) => {
		await expect(request('update', { ...weekly, ...params } as IDataObject)).rejects.toThrow(error);
	});
});
describe('Daily Notes task rows', () => {
	it('keeps each repeat rule on its own row for inbox and daily notes', async () => {
		const rows = [
			{ markdown: 'A', locationType: 'inbox', ...weekly },
			{ markdown: 'B', locationType: 'dailyNote', locationDate: 'tomorrow' },
		];
		expect(await batch('tasksToAdd', rows)).toEqual({
			tasks: [
				{ markdown: 'A', location: { type: 'inbox' }, repeat: fixed },
				{ markdown: 'B', location: { type: 'dailyNote', date: 'tomorrow' } },
			],
		});
	});
	it('edits, removes and leaves individual schedules alone in one request', async () => {
		expect(
			await batch('tasksToUpdate', [
				{ id: 'one', ...weekly, repeatMode: 'flexible' },
				{ id: 'two', repeatMode: 'remove', clearDates: ['deadlineDate'] },
				{ id: 'three', state: 'cancelled' },
			]),
		).toEqual({
			tasksToUpdate: [
				{ id: 'one', repeat: flexible },
				{ id: 'two', repeat: null, taskInfo: { deadlineDate: null } },
				{ id: 'three', taskInfo: { state: 'canceled' } },
			],
		});
	});
	it('validates every row before sending the batch', async () => {
		await expect(
			batch('tasksToAdd', [{ markdown: 'A' }, { markdown: 'B', ...weekly, repeatInterval: -1 }]),
		).rejects.toThrow(/interval|repeat every/i);
	});
	it('keeps the previous Daily Notes v1 payload', async () => {
		expect(
			await batch(
				'tasksToUpdate',
				[{ id: 'one', ...weekly, clearDates: ['scheduleDate'], deadlineDate: '2026-10-13' }],
				1,
			),
		).toEqual({ tasksToUpdate: [{ id: 'one', taskInfo: { deadlineDate: '2026-10-13' } }] });
	});
});
describe('n8n schedule controls', () => {
	for (const action of ['add', 'update'])
		for (const isDaily of [false, true]) {
			it(
				'shows only relevant settings for ' + (isDaily ? 'Daily Notes' : 'Space') + ' ' + action,
				() => {
					const desc = isDaily ? daily : space;
					const fields = isDaily
						? (
								field(action === 'add' ? 'tasksToAdd' : 'tasksToUpdate').options![0] as {
									values: INodeProperties[];
								}
							).values
						: desc.properties;
					const controls = (values: IDataObject, v = 2) => {
						const parameters = {
							resource: 'task',
							operation: action,
							connectionScope: 'space',
							...values,
						};
						return fields
							.filter((p) =>
								NodeHelpers.displayParameter(
									parameters,
									p,
									{ typeVersion: v, parameters } as INode,
									desc,
								),
							)
							.map((p) => p.name);
					};
					expect(controls({})).toContain('repeatMode');
					expect(controls({})).not.toContain('repeatInterval');
					expect(controls({}, 1)).not.toContain('repeatMode');
					expect(controls({}).includes('clearDates')).toBe(action === 'update');
					expect(controls(weekly)).toContain('repeatWeekdays');
					expect(controls({ ...weekly, repeatMode: 'flexible' })).not.toContain('repeatWeekdays');
					expect(controls({ ...weekly, repeatFrequency: 'monthly' })).toContain('repeatMonthDays');
					expect(controls({ ...weekly, repeatReminder: true })).toContain('repeatTime');
					expect(controls({ ...weekly, repeatMode: 'remove' })).not.toContain('repeatFrequency');
				},
			);
		}
});
