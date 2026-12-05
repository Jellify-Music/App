import { closeSync, openSync } from 'node:fs'

export type Output = { code: number; stdout: string; stderr: string }

export async function exec(
	command: string[],
	options: { cwd?: string; env?: Record<string, string | undefined> } = {},
): Promise<Output> {
	try {
		const child = Bun.spawn(command, {
			cwd: options.cwd,
			env: options.env ? { ...process.env, ...options.env } : undefined,
			stdout: 'pipe',
			stderr: 'pipe',
		})
		const [code, stdout, stderr] = await Promise.all([
			child.exited,
			new Response(child.stdout).text(),
			new Response(child.stderr).text(),
		])
		return { code, stdout, stderr }
	} catch (error) {
		return { code: 127, stdout: '', stderr: String(error) }
	}
}

export async function execInherit(
	command: string[],
	options: { cwd?: string; env?: Record<string, string | undefined> } = {},
): Promise<number> {
	console.log(`$ ${command.join(' ')}`)
	const child = Bun.spawn(command, {
		cwd: options.cwd,
		env: options.env ? { ...process.env, ...options.env } : undefined,
		stdout: 'inherit',
		stderr: 'inherit',
	})
	return child.exited
}

export function background(command: string[], logFile: string, options: { cwd?: string } = {}) {
	const fd = openSync(logFile, 'w')
	const child = Bun.spawn(command, { cwd: options.cwd, stdout: fd, stderr: fd })
	return async () => {
		child.kill()
		await child.exited
		closeSync(fd)
	}
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
