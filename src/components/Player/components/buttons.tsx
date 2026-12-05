import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useNowPlaying } from 'nitro-ui-player'
import Icon from '../../Global/components/icon'
import Spinner from '../../Global/components/spinner'
import { togglePlayback } from '../../../player/controls/playback'

const SPINNER_MARGIN = 10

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
