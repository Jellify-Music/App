import { availableParallelism } from 'node:os'

const pattern = new Bun.Glob('{src,Modules,parity,testing}/**/__tests__/**/*.test.{ts,tsx}')
const files: string[] = []
for await (const file of pattern.scan('.')) files.push(file)
files.sort()

const failures: string[] = []
let next = 0
async function worker() {
	while (next < files.length) {
		const file = files[next++]!
		const run = Bun.spawn(['bun', 'test', `./${file}`], { stdout: 'pipe', stderr: 'pipe' })
		const [code, out, err] = await Promise.all([
			run.exited,
			new Response(run.stdout).text(),
			new Response(run.stderr).text(),
		])
		if (code !== 0) {
			failures.push(file)
			process.stdout.write(out + err)
		}
	}
}
await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, worker))
console.log(`${files.length - failures.length}/${files.length} test files passed`)
if (failures.length > 0) {
	console.log(`Failed:\n${failures.join('\n')}`)
	process.exit(1)
}
