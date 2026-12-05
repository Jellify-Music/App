import { useEffect, useState } from 'react'
import { Image, type ImageProps } from 'nitro-ui-renderer'
import { createRemoteImage, type RemoteImageHandle } from './image'

export type RemoteImageProps = Omit<ImageProps, 'image'> & {
	url: string
	onFailure?: (error: unknown) => void
}

export function RemoteImage({ url, onFailure, recyclingKey, ...props }: RemoteImageProps) {
	const [current, setHandle] = useState<{ url: string; handle: RemoteImageHandle }>()
	useEffect(() => {
		const created = createRemoteImage(url, onFailure)
		setHandle({ url, handle: created })
		return () => created.release()
	}, [url])
	if (current?.url !== url) return null
	return <Image {...props} image={current.handle.image} recyclingKey={recyclingKey ?? url} />
}
