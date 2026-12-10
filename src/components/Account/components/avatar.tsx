import React, { useState } from 'react'
import Icon from '../../Global/components/icon'
import { RemoteImage } from '../../Global/utils/remote-image'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

const AVATAR_SIZE = 84

export default function AccountAvatar({ url }: { url: string | undefined }): React.JSX.Element {
	const [failedUrl, setFailedUrl] = useState<string>()

	return (
		<View
			layout={{
				width: AVATAR_SIZE,
				height: AVATAR_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
				overflow: 'hidden',
			}}
			style={[themed.background('background25'), { cornerRadius: AVATAR_SIZE / 2 }]}>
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
