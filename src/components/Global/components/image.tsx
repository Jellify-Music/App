import { useEffect, useState, type ComponentProps } from 'react'
import { View } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { type BaseItemDto, ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import { isEmpty } from 'lodash'
import { getBlurhashFromDto } from '../../../utils/parsing/blurhash'
import { getItemImageUrl, type ImageUrlOptions } from '../../../api/queries/image/utils'
import { supportedShadow } from '../../../utils/shadows'
import { colorTokens } from '../../../theme/tokens'
import {
	artworkTokens,
	clampRadius,
	getBorderRadius,
	isArtworkToken,
	type ArtworkToken,
} from '../utils/border-radius'
import { useTheme } from '../../../theme/ThemeProvider'
import JellifyLogo from '../../Branding/logo'
import Blurhash from './blurhash'
import { RemoteImage } from '../utils/remote-image'

type Length = number | `${number}%`

interface ItemImageProps {
	item: BaseItemDto
	customBlurhash?: string
	type?: ImageType
	cornered?: boolean | undefined
	circular?: boolean | undefined
	width?: ArtworkToken | number | `${number}%` | undefined
	height?: ArtworkToken | number | string | undefined
	testID?: string | undefined
	/** Image resolution options for requesting higher quality images */
	imageOptions?: ImageUrlOptions
	elevate?: boolean
	containerRef?: ComponentProps<typeof View>['ref']
	containerTestID?: string | undefined
	containerMargin?: { marginRight?: number; marginVertical?: 'auto' } | undefined
}

const ELEVATED_STYLE = {
	boxShadow: supportedShadow([
		{
			offsetY: 2,
			offsetX: 0,
			blurRadius: 4,
			spreadDistance: 1,
			color: colorTokens.darkBackground75,
		},
	]),
}

const BLURHASH_DECODE_SIZE = Platform.OS === 'android' ? 8 : 32

const fill = {
	position: 'absolute',
	top: 0,
	left: 0,
	width: '100%',
	height: '100%',
	overflow: 'hidden',
} as const

function toLength(value: ArtworkToken | number | string): Length {
	if (typeof value === 'number') return value
	if (isArtworkToken(value)) return artworkTokens[value].size
	return value as Length
}

function ItemImage({
	item,
	customBlurhash,
	type = ImageType.Primary,
	cornered,
	circular,
	width = '100%',
	height = '100%',
	testID,
	imageOptions,
	elevate,
	containerRef,
	containerTestID,
	containerMargin,
}: ItemImageProps): React.JSX.Element {
	const { color, neutral } = useTheme()

	const [failedToLoad, setFailedToLoad] = useState(false)

	const onError = () => {
		console.debug('Image failed to load')
		setFailedToLoad(true)
	}

	const imageUrl = getItemImageUrl(item, type, imageOptions)

	const blurhash = customBlurhash ?? getBlurhashFromDto(item, type)

	const layout = {
		width: toLength(width),
		height: toLength(height),
		alignSelf: 'center',
		overflow: 'hidden',
		...containerMargin,
	} as const

	const borderRadius: number = cornered
		? 0
		: clampRadius(getBorderRadius(circular, width), layout.width, layout.height)

	const displayImage = !isEmpty(imageUrl) && !failedToLoad

	const shadowStyle = elevate ? ELEVATED_STYLE : undefined

	useEffect(() => {
		setFailedToLoad(false)
	}, [item.Id])

	return displayImage ? (
		<View
			ref={containerRef}
			testID={containerTestID}
			layout={layout}
			style={{ cornerRadius: borderRadius, ...shadowStyle }}>
			<Blurhash
				blurhash={blurhash}
				layout={fill}
				decodeWidth={BLURHASH_DECODE_SIZE}
				decodeHeight={BLURHASH_DECODE_SIZE}
			/>
			<RemoteImage
				url={imageUrl!}
				testID={testID}
				resizeMode='cover'
				layout={fill}
				style={elevate ? { cornerRadius: borderRadius } : undefined}
				onFailure={onError}
			/>
		</View>
	) : (
		<View
			ref={containerRef}
			testID={containerTestID}
			layout={{ ...layout, alignItems: 'center', justifyContent: 'center' }}
			style={{ background: neutral, cornerRadius: borderRadius }}>
			<JellifyLogo size='67%' color={color} />
		</View>
	)
}

export default ItemImage
