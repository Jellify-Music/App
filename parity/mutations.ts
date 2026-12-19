import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

export type MutationName = 'testid' | 'limit' | 'move'

export type Mutation = {
	name: MutationName
	file: string
	find: string
	replace: string
	caughtBy: string
}

export const MUTATIONS: readonly Mutation[] = [
	{
		name: 'testid',
		file: 'src/components/Home/components/recently-played.tsx',
		find: 'testID={`recently-played-${index}`}',
		replace: 'testID={`recently-played-item-${index}`}',
		caughtBy: 'the home area fails where upstream passes',
	},
	{
		name: 'limit',
		file: 'src/configs/querying/index.config.ts',
		find: '\tRecents = 50,',
		replace: '\tRecents = 40,',
		caughtBy: 'a request with a different Limit under the same flow',
	},
	{
		name: 'move',
		file: 'src/components/Home/components/recently-played.tsx',
		find: "\t\t\t\tmarginHorizontal='2'\n",
		replace: "\t\t\t\tmarginHorizontal='2'\n\t\t\t\tmarginTop={24}\n",
		caughtBy: 'a screenshot pair that is different, with a diff overlay',
	},
]

export function assertUpstreamCopy(dir: string) {
	if (existsSync(path.join(dir, 'parity', 'run.ts')))
		throw new Error(`${dir} looks like Re-Jellify, not a copy of the upstream checkout`)
}

/** Applies mutations to an upstream checkout copy; each `find` must occur exactly once. */
export function applyMutations(dir: string, names: readonly MutationName[] = names_()) {
	assertUpstreamCopy(dir)
	for (const name of names) {
		const mutation = MUTATIONS.find((m) => m.name === name)
		if (!mutation) throw new Error(`Unknown mutation: ${name}`)
		const file = path.join(dir, mutation.file)
		const source = readFileSync(file, 'utf8')
		const parts = source.split(mutation.find)
		if (parts.length !== 2)
			throw new Error(
				`${mutation.file}: expected exactly one match for the ${name} mutation, found ${parts.length - 1}`,
			)
		writeFileSync(file, parts.join(mutation.replace))
	}
	return [...names]
}

function names_() {
	return MUTATIONS.map((m) => m.name)
}
