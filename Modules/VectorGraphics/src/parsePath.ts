export const MOVE = 0
export const LINE = 1
export const CUBIC = 2
export const CLOSE = 3

const TOKEN = /([MmLlHhVvCcSsQqTtZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g
const ARITY: Record<string, number> = {
	m: 2,
	l: 2,
	h: 1,
	v: 1,
	c: 6,
	s: 4,
	q: 4,
	t: 2,
	z: 0,
}

/**
 * Converts an SVG path string to a flat list of absolute commands: `MOVE x y`, `LINE x y`,
 * `CUBIC c1x c1y c2x c2y x y` and `CLOSE`. Quadratic curves are raised to cubics.
 */
export function parsePath(d: string): number[] {
	const out: number[] = []
	let command = ''
	let args: number[] = []
	let x = 0
	let y = 0
	let startX = 0
	let startY = 0
	let lastCubic: [number, number] | undefined
	let lastQuad: [number, number] | undefined

	const apply = (cmd: string, a: number[]) => {
		const relative = cmd === cmd.toLowerCase()
		const ox = relative ? x : 0
		const oy = relative ? y : 0
		let cubic: [number, number] | undefined
		let quad: [number, number] | undefined
		switch (cmd.toLowerCase()) {
			case 'm':
				x = a[0]! + ox
				y = a[1]! + oy
				startX = x
				startY = y
				out.push(MOVE, x, y)
				break
			case 'l':
				x = a[0]! + ox
				y = a[1]! + oy
				out.push(LINE, x, y)
				break
			case 'h':
				x = a[0]! + ox
				out.push(LINE, x, y)
				break
			case 'v':
				y = a[0]! + oy
				out.push(LINE, x, y)
				break
			case 'c':
				out.push(
					CUBIC,
					a[0]! + ox,
					a[1]! + oy,
					a[2]! + ox,
					a[3]! + oy,
					a[4]! + ox,
					a[5]! + oy,
				)
				cubic = [a[2]! + ox, a[3]! + oy]
				x = a[4]! + ox
				y = a[5]! + oy
				break
			case 's': {
				const c1x = lastCubic ? 2 * x - lastCubic[0] : x
				const c1y = lastCubic ? 2 * y - lastCubic[1] : y
				out.push(CUBIC, c1x, c1y, a[0]! + ox, a[1]! + oy, a[2]! + ox, a[3]! + oy)
				cubic = [a[0]! + ox, a[1]! + oy]
				x = a[2]! + ox
				y = a[3]! + oy
				break
			}
			case 'q':
			case 't': {
				const isQ = cmd.toLowerCase() === 'q'
				const qx = isQ ? a[0]! + ox : lastQuad ? 2 * x - lastQuad[0] : x
				const qy = isQ ? a[1]! + oy : lastQuad ? 2 * y - lastQuad[1] : y
				const ex = a[isQ ? 2 : 0]! + ox
				const ey = a[isQ ? 3 : 1]! + oy
				out.push(
					CUBIC,
					x + (2 / 3) * (qx - x),
					y + (2 / 3) * (qy - y),
					ex + (2 / 3) * (qx - ex),
					ey + (2 / 3) * (qy - ey),
					ex,
					ey,
				)
				quad = [qx, qy]
				x = ex
				y = ey
				break
			}
			case 'z':
				out.push(CLOSE)
				x = startX
				y = startY
				break
		}
		lastCubic = cubic
		lastQuad = quad
	}

	for (const match of d.matchAll(TOKEN)) {
		if (match[1]) {
			command = match[1]
			args = []
			if (ARITY[command.toLowerCase()] === 0) apply(command, [])
			continue
		}
		args.push(Number(match[2]))
		const arity = ARITY[command.toLowerCase()]
		if (arity !== undefined && arity > 0 && args.length === arity) {
			apply(command, args)
			args = []
			if (command === 'm') command = 'l'
			else if (command === 'M') command = 'L'
		}
	}
	return out
}
