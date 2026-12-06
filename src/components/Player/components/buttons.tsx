import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useNowPlaying } from 'nitro-ui-player'
import Icon from '../../Global/components/icon'
import IconButton from '../../Global/utils/icon-button'
import Spinner from '../../Global/components/spinner'
import { togglePlayback } from '../../../player/controls/playback'
import { sizeTokens } from '../../../theme/tokens'

const SPINNER_MARGIN = 10
const BUFFERING_BORDER_WIDTH = 4

export default function PlayPauseButton({
	flex,
}: {
	flex?: number | undefined
}): React.JSX.Element {
	const { currentState } = useNowPlaying()

	const iconName = currentState === 'playing' ? 'pause' : 'play'

	return (
		<View layout={{ justifyContent: 'center', alignItems: 'center', flex }}>
			{currentState === 'buffering' ? (
				<View
					className='border-primary rounded-full'
					layout={{
						width: sizeTokens['7'],
						height: sizeTokens['7'],
						alignItems: 'center',
						justifyContent: 'center',
						borderWidth: BUFFERING_BORDER_WIDTH,
					}}>
					<View layout={{ margin: SPINNER_MARGIN }}>
						<Spinner color='primary' />
					</View>
				</View>
			) : (
				<IconButton
					circular
					size='7'
					name={iconName}
					testID='play-button-test-id'
					onPress={togglePlayback}
				/>
			)}
		</View>
	)
}

export function PlayPauseIcon(): React.JSX.Element {
	const { currentState } = useNowPlaying()

	const iconName = currentState === 'playing' ? 'pause' : 'play'

	return currentState === 'buffering' ? (
		<View layout={{ margin: SPINNER_MARGIN }}>
			<Spinner color='primary' />
		</View>
	) : (
		<Icon name={iconName} color='primary' onPress={togglePlayback} />
	)
}
