const GAMMA = 2.2

const channels = (color: number) => [
	(color >>> 24) & 0xff,
	(color >>> 16) & 0xff,
	(color >>> 8) & 0xff,
	color & 0xff,
]

/** Reanimated's RGB interpolation: gamma 2.2 for r, g, b and linear alpha, clamped at the ends. */
export const interpolateColor = (value: number, inputRange: number[], colors: number[]) => {
	if (value <= inputRange[0]!) return colors[0]!
	const last = inputRange.length - 1
	if (value >= inputRange[last]!) return colors[last]!
	let i = 1
	while (value > inputRange[i]!) i++
	const t = (value - inputRange[i - 1]!) / (inputRange[i]! - inputRange[i - 1]!)
	const from = channels(colors[i - 1]!)
	const to = channels(colors[i]!)
	const mixed = from.map((c, k) => {
		const end = to[k]!
		if (k === 3) return Math.round(c + (end - c) * t)
		const linear = (c / 255) ** GAMMA + ((end / 255) ** GAMMA - (c / 255) ** GAMMA) * t
		return Math.round(linear ** (1 / GAMMA) * 255)
	})
	return ((mixed[0]! << 24) | (mixed[1]! << 16) | (mixed[2]! << 8) | mixed[3]!) >>> 0
}
