import { useEffect, useState } from 'react'
import { Image, type ImageProps } from 'nitro-ui-renderer'
import { ImageFactory, type Image as NativeImage } from 'nitro-ui-renderer/hybrids'
import { decodeBlurhash, isValidBlurhash } from '../../../utils/blurhash/decode'

interface BlurhashProps {
	blurhash: string
	width?: number
	height?: number
	layout?: ImageProps['layout']
	resizeMode?: ImageProps['resizeMode']
	decodeWidth?: number
	decodeHeight?: number
	decodePunch?: number
	decodeAsync?: boolean
}

const IMAGE_CACHE_LIMIT = 256

const decoded = new Map<string, NativeImage>()

function cacheKey(blurhash: string, width: number, height: number, punch: number) {
	return `${blurhash}|${width}|${height}|${punch}`
}

function remember(key: string, image: NativeImage) {
	decoded.delete(key)
	decoded.set(key, image)
	if (decoded.size > IMAGE_CACHE_LIMIT) decoded.delete(decoded.keys().next().value!)
}

export default function Blurhash({
	blurhash,
	width,
	height,
	layout,
	resizeMode = 'cover',
	decodeWidth = 32,
	decodeHeight = 32,
	decodePunch = 1,
	decodeAsync = false,
}: BlurhashProps): React.JSX.Element | null {
	const [image, setImage] = useState<NativeImage>()
	const hit = decoded.get(cacheKey(blurhash, decodeWidth, decodeHeight, decodePunch))

	useEffect(() => {
		let cancelled = false
		const key = cacheKey(blurhash, decodeWidth, decodeHeight, decodePunch)
		const cached = decoded.get(key)
		if (cached) {
			setImage(cached)
			return
		}
		if (
			!isValidBlurhash(blurhash) ||
			decodePunch <= 0 ||
			decodeWidth <= 0 ||
			decodeHeight <= 0
		) {
			setImage(undefined)
			return
		}
		const buffer = decodeBlurhash(blurhash, decodeWidth, decodeHeight, decodePunch).buffer
		const data = {
			buffer,
			width: decodeWidth,
			height: decodeHeight,
			pixelFormat: 'RGBA',
		} as const
		if (decodeAsync) {
			ImageFactory.loadFromRawPixelDataAsync(data).then((loaded) => {
				remember(key, loaded)
				if (!cancelled) setImage(loaded)
			})
		} else {
			const loaded = ImageFactory.loadFromRawPixelData(data)
			remember(key, loaded)
			setImage(loaded)
		}
		return () => {
			cancelled = true
		}
	}, [blurhash, decodeWidth, decodeHeight, decodePunch, decodeAsync])

	const shown = hit ?? image
	if (!shown) return null
	return <Image image={shown} resizeMode={resizeMode} layout={{ width, height, ...layout }} />
}
