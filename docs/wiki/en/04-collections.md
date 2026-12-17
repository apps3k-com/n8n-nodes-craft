# 04 · Collections

Collections are structured tables within Craft documents. Select a collection to load its schema. Add Items and Update Items expose supported typed fields rather than requiring a hand-written JSON body.

**Unreleased.** Leave Allow New Select Options off in Add Items and Update Items when using existing choices. The node omits the key unless the option evaluates to `true`. If the connection rejects the option, the node reports the error without retrying the write.

Delete Items accepts a single ID from a previous step, a comma-separated list or a JSON array such as `["item-1", "item-2"]` in Item IDs. Check the selected collection before deleting. An empty or malformed list stops the operation.

Supported mapping includes text, numbers, dates and select fields. Current select schemas with string options and legacy singleSelect object options are recognized. The available columns and options come from the live schema.

Relations: choose a relation field and select target rows. Labels use the target collection’s title field. A connection must be able to read the related collection to populate these choices.

Update Items in v2 offers Item Selection → Select Item for a named row. Map Item ID remains the default for existing automations and expressions. Keep IDs from earlier steps when building repeatable updates.

If schema or authentication fails, the picker reports the error. Do not interpret that error as an empty collection. Check the credential, connection scope and collection ID. Re-select the collection after changing credentials or schema.
