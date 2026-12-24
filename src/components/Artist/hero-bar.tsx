import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { Alert } from 'app-alert'
import { useTranslation } from 'react-i18next'
import { View } from 'unistyles'
import Icon from '../Global/components/icon'
import FavoriteButton from '../Global/components/favorite-button'
import Spinner from '../Global/components/spinner'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import useDownloadTracks, { useDeleteDownloads } from '../../hooks/downloads/mutations'
import { useAreAllDownloaded } from '../../hooks/downloads'
import { useEveryArtistTrack } from './queries'

const CONFIRM_ABOVE = 100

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
				height: top + 56,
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
	const { t } = useTranslation()

	const { data: tracks } = useEveryArtistTrack(artist.Id!)

	const { mutate: download, isPending: downloading } = useDownloadTracks()

	const { mutate: remove, isPending: removing } = useDeleteDownloads()

	const downloaded = useAreAllDownloaded(tracks?.map(({ Id }) => Id) ?? [])

	if (!tracks?.length) return null

	const confirm = (title: string, action: string, onPress: () => void) =>
		Alert.alert(title, t('common.trackCount', { count: tracks.length }), [
			{ text: t('common.cancel'), style: 'cancel' },
			{ text: action, onPress },
		])

	const onPress = () => {
		if (downloaded) {
			confirm(t('artist.removeDownloads'), t('common.delete'), () =>
				remove(tracks.map(({ Id }) => Id!)),
			)
		} else if (tracks.length > CONFIRM_ABOVE) {
			confirm(t('artist.downloadAll'), t('common.ok'), () => download(tracks))
		} else {
			download(tracks)
		}
	}

	const busy = downloading || removing

	return (
		<CircleButton
			testID='artist-download'
			label={downloaded ? t('artist.removeDownloads') : t('artist.downloadAll')}
			onPress={busy ? undefined : onPress}>
			{busy ? (
				<Spinner color='success' />
			) : (
				<Icon
					name={downloaded ? 'download-circle' : 'download-circle-outline'}
					color='success'
				/>
			)}
		</CircleButton>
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
			accessibilityLabel={label}
			gestureRecognizers={press}
			style={[themed.background('background75'), { cornerRadius: FULL_RADIUS }]}
			layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
			{children}
		</View>
	)
}
