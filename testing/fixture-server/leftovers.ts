/** Name prefixes that harness tests and agents give the items they create on the fixture. */
export const TEST_PREFIXES = ['issue-', 'Scratch ', 'review-']

export type FixtureItem = {
	Id: string
	Name: string
	Type: string
	DateCreated?: string
	ChildCount?: number
}

/** The items a test or an agent created, by name, each once. */
export function leftovers(items: FixtureItem[], prefixes = TEST_PREFIXES): FixtureItem[] {
	const found = new Map<string, FixtureItem>()
	for (const item of items)
		if (prefixes.some((prefix) => item.Name.startsWith(prefix))) found.set(item.Id, item)
	return [...found.values()].sort((a, b) => a.Name.localeCompare(b.Name))
}

export function describeItem(
	{ Id, Name, Type, DateCreated, ChildCount }: FixtureItem,
	owner: string,
) {
	const size = ChildCount === undefined ? '' : `${ChildCount} items`
	return [Type, Id, DateCreated ?? '', size, owner, JSON.stringify(Name)].join('\t')
}
