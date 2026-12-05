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

	useEffect(() => {
		let cancelled = false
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
			ImageFactory.loadFromRawPixelDataAsync(data).then((decoded) => {
				if (!cancelled) setImage(decoded)
			})
		} else {
			setImage(ImageFactory.loadFromRawPixelData(data))
		}
		return () => {
			cancelled = true
		}
	}, [blurhash, decodeWidth, decodeHeight, decodePunch, decodeAsync])

	if (!image) return null
	return <Image image={image} resizeMode={resizeMode} layout={{ width, height, ...layout }} />
}
