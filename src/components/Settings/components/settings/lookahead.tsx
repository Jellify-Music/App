import { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { usePlayerSettingsStore } from '../../../../stores/settings/player'
import Slider from '../../../Global/components/slider'
import JText from '../../../Global/components/text'
import { useTheme } from '../../../../theme/ThemeProvider'
import { getTokenValue } from '../../../../theme/helpers'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../../../theme/tokens'

const valueMetrics = sizableTextMetrics('4')
const valuePaddingBottom =
	'paddingBottom' in valueMetrics.layout ? valueMetrics.layout.paddingBottom : 0

export default function LookaheadSettings() {
	const { t } = useTranslation()

	const lookahead = usePlayerSettingsStore((state) => state.lookahead)
	const setLookahead = usePlayerSettingsStore((state) => state.setLookahead)

	const { primary, neutral } = useTheme()

	const [initialLookahead] = useState(lookahead)

	return (
		<View layout={{ gap: spaceTokens['3'] }}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					width: '100%',
				}}>
				<View layout={{ flex: 1 }}>
					<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
						{t('settings.lookahead.title')}
					</JText>
					<JText fontSize='2' {...sizableTextMetrics('2')} color='borderColor'>
						{t('settings.lookahead.description')}
					</JText>
				</View>

				<JText
					fontSize='4'
					lineHeight={valueMetrics.lineHeight}
					fontWeight='6'
					fontVariant={['tabular-nums']}
					color='primary'
					className='border-primary'
					layout={{
						flexShrink: 1,
						borderWidth: spaceTokens['1'],
						padding: spaceTokens['2'],
						paddingBottom: spaceTokens['2'] + valuePaddingBottom,
					}}
					style={{ cornerRadius: radiusTokens['2'] }}>
					{lookahead}
				</JText>
			</View>

			<Slider
				value={initialLookahead}
				onValueUpdate={setLookahead}
				onValueChange={setLookahead}
				maxValue={10}
				thumbWidth={8}
				color={primary}
				backgroundColor={neutral}
				thumbShadowColor='black'
				trackHeight={getTokenValue('2')!}
				step={1}
			/>
		</View>
	)
}
