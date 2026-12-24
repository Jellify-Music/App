import { useState } from 'react'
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
import { useAreAllDownloaded, useHasDownloadsByArtist } from '../../hooks/downloads'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import { useEveryArtistTrack } from './queries'

const CONFIRM_ABOVE = 100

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
	const { t } = useTranslation()

	// The track list is only fetched on page open if some of it may already be downloaded
	const [requested, setRequested] = useState(false)
	const hasDownloads = useHasDownloadsByArtist(artist.Id!)

	const {
		data: tracks,
		refetch,
		isFetching,
	} = useEveryArtistTrack(artist.Id!, hasDownloads || requested)

	const { mutate: download, isPending: downloading } = useDownloadTracks()

	const { mutate: remove, isPending: removing } = useDeleteDownloads()

	const allDownloaded = useAreAllDownloaded(tracks?.map(({ Id }) => Id) ?? [])
	const downloaded = !!tracks?.length && allDownloaded

	const confirm = (title: string, count: number, action: string, onPress: () => void) =>
		Alert.alert(title, t('common.trackCount', { count }), [
			{ text: t('common.cancel'), style: 'cancel' },
			{ text: action, onPress },
		])

	const onPress = async () => {
		setRequested(true)

		let every = tracks
		if (!every) {
			const result = await refetch()
			if (result.error) handleError(result.error, LoggingContext.Downloads, 'download')
			every = result.data
		}
		if (!every?.length) return

		const items = every
		if (downloaded) {
			confirm(t('artist.removeDownloads'), items.length, t('common.delete'), () =>
				remove(items.map(({ Id }) => Id!)),
			)
		} else if (items.length > CONFIRM_ABOVE) {
			confirm(t('artist.downloadAll'), items.length, t('common.ok'), () => download(items))
		} else {
			download(items)
		}
	}

	const busy = downloading || removing || (requested && isFetching)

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
