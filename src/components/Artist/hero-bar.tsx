import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { View } from 'unistyles'
import Icon from '../Global/components/icon'
import FavoriteButton from '../Global/components/favorite-button'
import DownloadButton from '../Global/components/download-button'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import { useHasDownloadsByArtist } from '../../hooks/downloads'
import { useDownloadQueueStore } from '../../stores/downloads-queue'
import { useEveryArtistTrack } from './queries'

/** The bar's height below the status bar. */
export const HERO_BAR_HEIGHT = 56

/** Back, download and favourite. Stays put while the page scrolls under it. */
export default function ArtistHeroBar({ artist, solid }: { artist: BaseItemDto; solid: boolean }) {
	const { t } = useTranslation()

	const navigation = useNavigation()

	const { top } = useSafeAreaInsets()

	return (
		<View
			style={solid ? themed.background('background') : undefined}
			layout={{
				position: 'absolute',
				top: 0,
				left: 0,
				right: 0,
				paddingTop: top,
				paddingHorizontal: 12,
				height: top + HERO_BAR_HEIGHT,
				flexDirection: 'row',
				alignItems: 'center',
				justifyContent: 'space-between',
			}}>
			<CircleButton
				testID='artist-back'
				label={t('common.goBack')}
				onPress={() => navigation.goBack()}>
				<Icon name='arrow-left' />
			</CircleButton>

			<View layout={{ flexDirection: 'row', gap: 8 }}>
				<DownloadAllButton artist={artist} />
				<CircleButton>
					<FavoriteButton item={artist} />
				</CircleButton>
			</View>
		</View>
	)
}

function DownloadAllButton({ artist }: { artist: BaseItemDto }) {
	const group = `artist:${artist.Id}`

	// The track list is only fetched on page open if some of it may be downloaded or on its way
	const hasDownloads = useHasDownloadsByArtist(artist.Id!)
	const downloading = useDownloadQueueStore((state) =>
		Object.values(state.tracks).some((track) => track.group === group),
	)

	const { data: tracks, refetch } = useEveryArtistTrack(artist.Id!, hasDownloads || downloading)

	return (
		<DownloadButton
			tracks={tracks}
			group={group}
			alwaysConfirmRemoval
			load={async () => {
				const result = await refetch()
				if (result.error) throw result.error
				return result.data
			}}
			container={({ testID, label, onPress, children }) => (
				<CircleButton testID={testID} label={label} onPress={onPress}>
					{children}
				</CircleButton>
			)}
		/>
	)
}

function CircleButton({
	testID,
	label,
	onPress,
	children,
}: {
	testID?: string
	label?: string
	onPress?: (() => void) | undefined
	children: React.ReactNode
}) {
	const press = usePressable(onPress ? { onPress, opacity: 0.5 } : {})

	return (
		<View
			testID={testID}
			accessible={label !== undefined}
			accessibilityLabel={label}
			gestureRecognizers={press}
			style={[themed.background('background75'), { cornerRadius: FULL_RADIUS }]}
			layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
			{children}
		</View>
	)
}
