import path from 'node:path'
import { parseArgs } from 'node:util'
import { applyMutations, MUTATIONS, type MutationName } from './mutations'

const { values } = parseArgs({
	options: { dir: { type: 'string' }, only: { type: 'string' } },
})

if (!values.dir) {
	console.error(
		'Usage: bun parity/mutate.ts --dir <copy of the upstream checkout> [--only testid,limit,move]',
	)
	process.exit(2)
}

const only = values.only?.split(',').filter(Boolean) as MutationName[] | undefined
const target = path.resolve(values.dir)
const applied = applyMutations(target, only)
for (const name of applied)
	console.log(`${name}: ${MUTATIONS.find((m) => m.name === name)!.caughtBy}`)
