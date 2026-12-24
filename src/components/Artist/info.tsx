import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { Linking } from 'app-linking'
import { View } from 'unistyles'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import JText from '../Global/components/text'
import { usePressable } from '../../theme/pressable'
import { sizableTextMetrics } from '../../theme/tokens'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'

export function artistLinks(artist: BaseItemDto) {
	const name = encodeURIComponent(artist.Name ?? '')
	const mbid = artist.ProviderIds?.MusicBrainzArtist
	const links: { label: string; icon: MaterialDesignIconsIconName; url: string }[] = []

	if (mbid)
		links.push({
			label: 'MusicBrainz',
			icon: 'music-box-outline',
			url: `https://musicbrainz.org/artist/${encodeURIComponent(mbid)}`,
		})
	if (!name) return links

	links.push(
		{
			label: 'Wikipedia',
			icon: 'wikipedia',
			url: `https://en.wikipedia.org/w/index.php?search=${name}`,
		},
		{
			label: 'YouTube',
			icon: 'youtube',
			url: `https://www.youtube.com/results?search_query=${name}`,
		},
		{
			label: 'Bandsintown',
			icon: 'ticket-outline',
			url: `https://www.bandsintown.com/a?search_term=${name}`,
		},
	)
	return links
}

export default function ArtistInfo({ artist }: { artist: BaseItemDto }) {
	return (
		<View layout={{ paddingHorizontal: 12, paddingTop: 14, gap: 12 }}>
			{artist.Genres?.length ? (
				<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
					{artist.Genres.join(' • ')}
				</JText>
			) : null}
			{artist.Overview ? (
				<JText fontSize='3' {...sizableTextMetrics('3')}>
					{artist.Overview}
				</JText>
			) : null}
			{artistLinks(artist).map((link) => (
				<LinkRow key={link.label} {...link} />
			))}
		</View>
	)
}

function LinkRow({ label, icon, url }: ReturnType<typeof artistLinks>[number]) {
	const press = usePressable({
		onPress: () => {
			Linking.openURL(url).catch((error) => handleError(error, LoggingContext.UI, 'openLink'))
		},
		opacity: 0.5,
	})

	return (
		<View
			gestureRecognizers={press}
			layout={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
			<Icon name={icon} color='primary' />
			<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
				{label}
			</JText>
		</View>
	)
}
