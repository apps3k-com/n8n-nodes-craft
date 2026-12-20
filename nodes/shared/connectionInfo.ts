import type { IDataObject, INodeExecutionData, INodeProperties } from 'n8n-workflow';
import { incomplete } from './structure';
import { craftDate } from './craftDate';

const unavailable =
	'Craft did not return the Space name and local time. Check your credentials and try again.';

/** Use the date in Craft's local clock, even when n8n is already on another day. */
export async function connectionInfo(items: INodeExecutionData[]): Promise<INodeExecutionData[]> {
	if (items.length !== 1 || incomplete(items[0].json)) throw new Error(unavailable);
	const { space, utc } = items[0].json as { space?: IDataObject; utc?: IDataObject };
	const name = space?.name,
		zone = space?.timezone,
		local = space?.time,
		universal = utc?.time;
	if (
		typeof name !== 'string' ||
		!name.trim() ||
		typeof zone !== 'string' ||
		!zone.trim() ||
		typeof local !== 'string' ||
		typeof universal !== 'string' ||
		![local, universal].every(
			(t) =>
				/^\d{4}-\d\d-\d\dT\d\d:\d\d.*(?:Z|[+-]\d\d:\d\d)$/.test(t) &&
				Number.isFinite(Date.parse(t)),
		)
	)
		throw new Error(unavailable);
	const today = craftDate(local.slice(0, 10), 'Craft date');
	// Return only the fields needed to identify the destination. Never forward a requester or link template.
	return [
		{
			...items[0],
			json: { spaceName: name, timeZone: zone, today, localTime: local, utcTime: universal },
		},
	];
}

export const connectionOperation: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['connection'], '@version': [2] } },
	default: 'getInfo',
	options: [
		{
			name: 'Get Info',
			value: 'getInfo',
			action: 'Get connection info',
			description:
				'See the connected Space, its time zone and today’s date. This does not check write access.',
			routing: {
				request: { method: 'GET', url: '/connection' },
				output: { postReceive: [connectionInfo] },
			},
		},
	],
};
