const CHARACTERS =
	'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~'

const DIGITS = new Map<string, number>()
for (let i = 0; i < CHARACTERS.length; i++) DIGITS.set(CHARACTERS[i], i)

function decode83(value: string, start: number, end: number): number {
	let result = 0
	for (let i = start; i < end; i++) {
		const digit = DIGITS.get(value[i])
		if (digit === undefined) throw new Error(`Invalid blurhash character: ${value[i]}`)
		result = result * 83 + digit
	}
	return result
}

function srgbToLinear(value: number): number {
	const v = value / 255
	return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

function linearToSrgb(value: number): number {
	const v = Math.max(0, Math.min(1, value))
	return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255)
}

function signPow(value: number, exp: number): number {
	return Math.sign(value) * Math.pow(Math.abs(value), exp)
}

function decodeAc(value: number, maximumValue: number): [number, number, number] {
	const quantR = Math.floor(value / (19 * 19))
	const quantG = Math.floor(value / 19) % 19
	const quantB = value % 19
	return [
		signPow((quantR - 9) / 9, 2) * maximumValue,
		signPow((quantG - 9) / 9, 2) * maximumValue,
		signPow((quantB - 9) / 9, 2) * maximumValue,
	]
}

export function isValidBlurhash(blurhash: string): boolean {
	if (typeof blurhash !== 'string' || blurhash.length < 6) return false
	const sizeFlag = DIGITS.get(blurhash[0])
	if (sizeFlag === undefined) return false
	const numY = Math.floor(sizeFlag / 9) + 1
	const numX = (sizeFlag % 9) + 1
	return blurhash.length === 4 + 2 * numX * numY
}

/**
 * Decodes a blurhash into opaque RGBA bytes, `width * height * 4` long.
 */
export function decodeBlurhash(
	blurhash: string,
	width: number,
	height: number,
	punch: number = 1,
): Uint8Array<ArrayBuffer> {
	if (!isValidBlurhash(blurhash)) throw new Error('Invalid blurhash')
	if (punch <= 0 || width <= 0 || height <= 0) throw new Error('Invalid blurhash decode size')

	const sizeFlag = decode83(blurhash, 0, 1)
	const numY = Math.floor(sizeFlag / 9) + 1
	const numX = (sizeFlag % 9) + 1
	const maximumValue = ((decode83(blurhash, 1, 2) + 1) / 166) * punch

	const colors = new Float64Array(numX * numY * 3)
	const dc = decode83(blurhash, 2, 6)
	colors[0] = srgbToLinear(dc >> 16)
	colors[1] = srgbToLinear((dc >> 8) & 255)
	colors[2] = srgbToLinear(dc & 255)
	for (let i = 1; i < numX * numY; i++) {
		const [r, g, b] = decodeAc(decode83(blurhash, 4 + i * 2, 6 + i * 2), maximumValue)
		colors[i * 3] = r
		colors[i * 3 + 1] = g
		colors[i * 3 + 2] = b
	}

	const basisX = new Float64Array(width * numX)
	for (let x = 0; x < width; x++)
		for (let i = 0; i < numX; i++) basisX[x * numX + i] = Math.cos((Math.PI * x * i) / width)
	const basisY = new Float64Array(height * numY)
	for (let y = 0; y < height; y++)
		for (let j = 0; j < numY; j++) basisY[y * numY + j] = Math.cos((Math.PI * y * j) / height)

	const pixels = new Uint8Array(new ArrayBuffer(width * height * 4))
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let r = 0
			let g = 0
			let b = 0
			for (let j = 0; j < numY; j++) {
				const by = basisY[y * numY + j]
				for (let i = 0; i < numX; i++) {
					const basis = basisX[x * numX + i] * by
					const index = (i + j * numX) * 3
					r += colors[index] * basis
					g += colors[index + 1] * basis
					b += colors[index + 2] * basis
				}
			}
			const offset = (x + y * width) * 4
			pixels[offset] = linearToSrgb(r)
			pixels[offset + 1] = linearToSrgb(g)
			pixels[offset + 2] = linearToSrgb(b)
			pixels[offset + 3] = 255
		}
	}
	return pixels
}
