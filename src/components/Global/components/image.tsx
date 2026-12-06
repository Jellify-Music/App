import { useEffect, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { type BaseItemDto, ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import { isEmpty } from 'lodash'
import { getBlurhashFromDto } from '../../../utils/parsing/blurhash'
import { getItemImageUrl, type ImageUrlOptions } from '../../../api/queries/image/utils'
import { supportedShadow } from '../../../utils/shadows'
import { colorTokens, sizeTokens, type SizeToken } from '../../../theme/tokens'
import { clampRadius, getBorderRadius } from '../utils/border-radius'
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
	width?: SizeToken | number | `${number}%` | undefined
	height?: SizeToken | number | string | undefined
	testID?: string | undefined
	/** Image resolution options for requesting higher quality images */
	imageOptions?: ImageUrlOptions
	elevate?: boolean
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

function isSizeToken(value: unknown): value is SizeToken {
	return typeof value === 'string' && value in sizeTokens
}

function toLength(value: SizeToken | number | string): Length {
	if (typeof value === 'number') return value
	if (isSizeToken(value)) return sizeTokens[value]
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
	} as const

	const borderRadius: number = cornered
		? 0
		: clampRadius(getBorderRadius(circular, width), layout.width, layout.height)

	const displayImage = !isEmpty(imageUrl) && !failedToLoad

	const shadowStyle = elevate
		? {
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
		: undefined

	useEffect(() => {
		setFailedToLoad(false)
	}, [item.Id])

	return displayImage ? (
		<View layout={layout} style={{ cornerRadius: borderRadius, ...shadowStyle }}>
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
			layout={{ ...layout, alignItems: 'center', justifyContent: 'center' }}
			style={{ background: neutral, cornerRadius: borderRadius }}>
			<JellifyLogo size='67%' color={color} />
		</View>
	)
}

export default ItemImage
