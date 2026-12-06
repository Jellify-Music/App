import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import { useArtistContext } from '../../providers/Artist'
import ItemRow from '../Global/components/item-row'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import { bodyLineHeights, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

const labelMetrics = sizableTextMetrics('3', undefined, bodyLineHeights['3'])

export default function SimilarArtists(): React.JSX.Element | null {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()
	const { artist, similarArtists, fetchingSimilarArtists, fetchingAlbums, albums } =
		useArtistContext()

	if (fetchingAlbums && !albums) return null

	const similar = similarArtists?.slice(0, 5) ?? []

	return (
		<View>
			<JText
				fontSize='3'
				fontWeight='6'
				lineHeight={labelMetrics.lineHeight}
				layout={{ ...labelMetrics.layout, margin: spaceTokens['2'] }}>
				{t('artist.similarTo', {
					name: artist.Name ?? t('placeholders.unknownArtist'),
				})}
			</JText>

			{similar.length > 0 ? (
				similar.map((similarArtist) => (
					<ItemRow
						key={similarArtist.Id}
						item={similarArtist}
						onPress={() => {
							navigation.push('Artist', {
								artist: similarArtist,
							})
						}}
					/>
				))
			) : (
				<ListEmptyComponent fetchingSimilarArtists={fetchingSimilarArtists} />
			)}
		</View>
	)
}

interface ListEmptyComponentProps {
	fetchingSimilarArtists: boolean
}

function ListEmptyComponent({ fetchingSimilarArtists }: ListEmptyComponentProps) {
	const { t } = useTranslation()

	return fetchingSimilarArtists ? (
		<View layout={{ alignItems: 'center' }}>
			<Spinner />
		</View>
	) : (
		<JText fontSize='3' color='neutral' textAlign='center' {...sizableTextMetrics('3')}>
			{t('artist.noSimilarArtists')}
		</JText>
	)
}
