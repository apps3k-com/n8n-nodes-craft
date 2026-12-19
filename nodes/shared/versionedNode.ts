import type {
	INodeProperties,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeHelpers, VersionedNodeType } from 'n8n-workflow';

/** Evaluate only version conditions. The editor still evaluates scope, operation and user choices. */
function appliesToVersion(field: INodeProperties | INodePropertyOptions, version: number) {
	const show = field.displayOptions?.show?.['@version'];
	const hide = field.displayOptions?.hide?.['@version'];
	if (!show && !hide) return true;
	const displayOptions = {
		show: show ? { '@version': show } : undefined,
		hide: hide ? { '@version': hide } : undefined,
	};
	return NodeHelpers.displayParameter(
		{},
		{ ...field, displayOptions },
		{ typeVersion: version },
		null,
	);
}

/** Filter nested options and fixed collection rows without serializing away routing hooks. */
function versionField(field: INodeProperties, version: number): INodeProperties {
	if (!field.options) return field;
	const options = field.options
		.filter((option) => 'values' in option || appliesToVersion(option, version))
		.map((option) => {
			if ('values' in option) return { ...option, values: versionFields(option.values, version) };
			if ('type' in option) return versionField(option, version);
			return option;
		});
	return { ...field, options };
}

/** Select the fields belonging to one n8n node version. */
function versionFields(fields: INodeProperties[], version: number) {
	return fields
		.filter((field) => appliesToVersion(field, version))
		.map((field) => versionField(field, version));
}

/**
 * The n8n AI catalogue reads the first matching selector and field, without evaluating @version.
 * Register separate descriptions so the catalogue and execution use the same versioned fields.
 */
export abstract class VersionedCraftNode<T extends INodeType> extends VersionedNodeType {
	readonly description: INodeTypeDescription;
	readonly methods: T['methods'];

	constructor({ description, methods }: T) {
		const versions = Array.isArray(description.version)
			? description.version
			: [description.version];
		const nodeVersions: Record<number, INodeType> = {};
		for (const version of versions) {
			nodeVersions[version] = {
				description: {
					...description,
					// Keep the array form used by Craft. n8n 3.6 injects a synthetic Custom API Call
					// into every resource when a scalar version equals the default version.
					version: [version],
					properties: versionFields(description.properties, version),
				},
				methods,
			};
		}
		super(nodeVersions, description);
		// Some catalogue clients read the wrapper directly without resolving a version.
		this.description = { ...this.getNodeType().description };
		this.methods = methods;
	}
}
