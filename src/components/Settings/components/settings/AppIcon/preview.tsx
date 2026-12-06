import React from 'react'
import { Image } from 'nitro-ui-renderer'
import type { AppIconConfig } from '../../../../../types/Artwork/icon'
import useIsLightMode from '../../../../../hooks/use-is-light-mode'

export default function AppIconPreview({
	appIcon,
	size,
}: {
	appIcon: AppIconConfig
	size: number
}): React.JSX.Element {
	const isLightMode = useIsLightMode()

	const preview = isLightMode ? appIcon.preview.light : appIcon.preview.dark

	return <Image image={preview} resizeMode='contain' layout={{ width: size, height: size }} />
}
