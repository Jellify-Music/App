import { useEffect, useState } from 'react'
import { Image, type ImageProps } from 'nitro-ui-renderer'
import { createRemoteImage, onImageMemoryCleared } from './image'

export type RemoteImageProps = Omit<ImageProps, 'image'> & {
	url: string
	onFailure?: (error: unknown) => void
}

export function RemoteImage({ url, onFailure, recyclingKey, ...props }: RemoteImageProps) {
	const [current, setCurrent] = useState(() => ({
		url,
		handle: createRemoteImage(url, onFailure),
	}))
	if (current.url !== url) setCurrent({ url, handle: createRemoteImage(url, onFailure) })

	useEffect(() => () => current.handle.release(), [current.handle])

	useEffect(
		() =>
			onImageMemoryCleared(() =>
				setCurrent((previous) => ({
					url: previous.url,
					handle: createRemoteImage(previous.url, onFailure),
				})),
			),
		[onFailure],
	)

	return (
		<Image
			androidEnableHardwareBitmap
			{...props}
			image={current.handle.image}
			recyclingKey={recyclingKey ?? current.url}
		/>
	)
}
