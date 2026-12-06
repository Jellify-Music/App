import React, { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import Icon from '../../Global/components/icon'
import { RemoteImage } from '../../Global/utils/remote-image'
import { sizeTokens } from '../../../theme/tokens'

const AVATAR_SIZE = sizeTokens['8']

export default function AccountAvatar({ url }: { url: string | undefined }): React.JSX.Element {
	const [failedUrl, setFailedUrl] = useState<string>()

	return (
		<View
			className='bg-background25'
			layout={{
				width: AVATAR_SIZE,
				height: AVATAR_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
				overflow: 'hidden',
			}}
			style={{ cornerRadius: AVATAR_SIZE / 2 }}>
			<Icon name='account-music' color='background' size='10' />
			{url && failedUrl !== url && (
				<RemoteImage
					url={url}
					resizeMode='cover'
					layout={{
						position: 'absolute',
						top: 0,
						left: 0,
						width: '100%',
						height: '100%',
					}}
					onFailure={() => setFailedUrl(url)}
				/>
			)}
		</View>
	)
}
