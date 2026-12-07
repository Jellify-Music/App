import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useSheetBottomInset, useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { Linking } from 'nitro-ui-core'
import { useTranslation } from 'react-i18next'
import JText from '../../components/Global/components/text'
import { usePressable } from '../../theme/pressable'
import { PRIVACY_POLICY_URL } from '../../configs/privacy.config'
import { sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import type { PrivacyPolicyProps } from '../types'

const LINK_PATTERN = /^(.*)<link>(.*)<\/link>(.*)$/s

function LinkWord({ word, onPress }: { word: string; onPress: () => void }): React.JSX.Element {
	const press = usePressable({ onPress })
	return (
		<View gestureRecognizers={press}>
			<JText fontSize='3' {...sizableTextMetrics('3')}>
				{word}
			</JText>
		</View>
	)
}

export default function PrivacyPolicyScreen(_props: PrivacyPolicyProps): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()
	const sheetBottom = useSheetBottomInset()

	const onGlitchTipPress = () => {
		Linking.openURL(PRIVACY_POLICY_URL)
	}

	const [, before = '', link = '', after = ''] = LINK_PATTERN.exec(t('privacy.readMore')) ?? []
	const words = (text: string, linked: boolean) =>
		text
			.split(/(?<=\s)/)
			.filter((word) => word !== '')
			.map((word, index) =>
				linked ? (
					<LinkWord key={`${word}${index}`} word={word} onPress={onGlitchTipPress} />
				) : (
					<JText key={`${word}${index}`} fontSize='3' {...sizableTextMetrics('3')}>
						{word}
					</JText>
				),
			)

	return (
		<View
			layout={{
				alignItems: 'center',
				justifyContent: 'center',
				marginHorizontal: spaceTokens['2'],
				marginTop: bottom,
				marginBottom: sheetBottom,
				gap: spaceTokens['4'],
			}}>
			<JText fontSize='3' {...sizableTextMetrics('3')} textAlign='center' fontWeight='6'>
				{t('privacy.intro')}
			</JText>

			<JText fontSize='3' {...sizableTextMetrics('3')} textAlign='center'>
				{t('privacy.purpose')}
			</JText>

			<JText fontSize='3' {...sizableTextMetrics('3')} textAlign='center'>
				{t('privacy.optional')}
			</JText>

			<View layout={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
				{words(before, false)}
				{words(link, true)}
				{words(after, false)}
			</View>
		</View>
	)
}
