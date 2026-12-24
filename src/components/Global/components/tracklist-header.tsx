import type { ReactNode } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import type { Queue } from '../../../services/types/queue-item'
import { loadNewQueue } from '../../../player/queuing'
import { lineBoxMetrics } from '../../../theme/tokens'
import { InstantMixIconButton } from './instant-mix-button'
import Icon from './icon'
import ItemImage from './image'
import JText from './text'
import Button from '../utils/button'
import { RunTimeTicks } from '../utils/time-codes'
import { fadeInDown } from '../utils/Animated'

const enterFadeInDown = (view: ViewSpec | null) => {
	if (view) fadeInDown(view)
}

/**
 * The top of a playlist-like screen: artwork, name, running time, and the shuffle, play and
 * instant mix controls.
 */
export default function TracklistHeader({
	item,
	title,
	runTimeTicks,
	tracks,
	queue,
	editor,
}: {
	/** Supplies the artwork and seeds the instant mix. */
	item: BaseItemDto
	title: string
	runTimeTicks: number | null | undefined
	tracks: BaseItemDto[]
	queue: Queue
	/** Takes the place of the name and controls while the list is being edited. */
	editor?: ReactNode
}): React.JSX.Element {
	return (
		<View
			layout={{
				paddingTop: 2,
				margin: 7,
				gap: 7,
			}}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'center',
					padding: 7,
				}}>
				<ItemImage item={item} width='15' height='15' elevate />
			</View>

			{editor ? (
				<>
					<View ref={enterFadeInDown}>{editor}</View>
					<View layout={{ width: 32, height: 32 }} />
				</>
			) : (
				<>
					<View ref={enterFadeInDown}>
						<View layout={{ alignItems: 'center', gap: 7 }}>
							<JText
								fontSize={22}
								{...lineBoxMetrics(22, 26)}
								fontWeight={600}
								textAlign='center'
								numberOfLines={5}>
								{title}
							</JText>

							<RunTimeTicks>{runTimeTicks}</RunTimeTicks>
						</View>
					</View>

					<View ref={enterFadeInDown}>
						<Controls item={item} tracks={tracks} queue={queue} />
					</View>
				</>
			)}
		</View>
	)
}

function Controls({
	item,
	tracks,
	queue,
}: {
	item: BaseItemDto
	tracks: BaseItemDto[]
	queue: Queue
}): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const play = async (shuffled: boolean) => {
		if (tracks.length === 0) return

		await loadNewQueue({
			track: tracks[0]!,
			index: 0,
			tracklist: tracks,
			queue,
			shuffled,
			startPlayback: true,
		})
	}

	return (
		<View layout={{ flexDirection: 'row', justifyContent: 'center', gap: 7 }}>
			<Icon
				layout={{ flex: 1 }}
				onPress={async () => await play(true)}
				name='shuffle'
				accessibilityLabel={t('common.shuffle')}
				color='primary'
				size='7'
			/>

			<Button
				layout={{ flex: 3 }}
				backgroundColor='primary'
				onPress={async () => await play(false)}
				icon={<Icon name='play' color='background' size='7' />}>
				<JText fontSize='2' fontWeight='6' color='background'>
					{t('common.play')}
				</JText>
			</Button>

			<InstantMixIconButton
				item={item}
				navigation={navigation}
				size='7'
				layout={{ flex: 1 }}
			/>
		</View>
	)
}
