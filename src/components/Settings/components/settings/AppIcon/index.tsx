import React, { useEffect, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { getActiveIcon, setIcon } from 'app-appicon'
import Toast from '../../../../Toast/toast-ref'
import JText from '../../../../Global/components/text'
import type { AppIconConfig, AppIconValue } from '../../../../../types/Artwork/icon'
import { APP_ICONS } from '../../../../../configs/styling/icon'
import { applyHapticFeedback } from '../../../../../utils/haptics'
import { handleError } from '../../../../../utils/errors'
import { LoggingContext } from '../../../../../utils/logging'
import { sizableTextMetrics, spaceTokens } from '../../../../../theme/tokens'
import AppIconCard from './card'
import { findActiveIcon, selectAppIcon } from './selection'

export default function AppIconSettings(): React.JSX.Element {
	const { t } = useTranslation()

	const [selected, setSelected] = useState<AppIconValue>('Default')

	useEffect(() => {
		getActiveIcon()
			.then((nativeName) => {
				const active = findActiveIcon(nativeName)
				if (active) setSelected(active)
			})
			.catch((error) => console.warn('Unable to get active app icon', error))
	}, [])

	const handleSelect = (appIcon: AppIconConfig) => {
		if (appIcon.value === selected) return

		applyHapticFeedback('info')

		selectAppIcon(appIcon, selected, {
			setSelected,
			setIcon,
			onSuccess: () => {
				applyHapticFeedback('success')
				if (Platform.OS !== 'ios') {
					Toast.show({
						type: 'success',
						text1: t('settings.appIcon.updated', {
							name: appIcon.value.toLocaleLowerCase(),
						}),
					})
				}
			},
			onError: (error) => handleError(error, LoggingContext.UI, 'setAppIcon'),
		})
	}

	return (
		<View layout={{ gap: spaceTokens['3'] }}>
			<View>
				<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
					{t('settings.appIcon.title')}
				</JText>
				{Platform.OS === 'android' && (
					<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
						{t('settings.appIcon.description')}
					</JText>
				)}
			</View>
			<View layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
				{APP_ICONS.map((appIcon) => (
					<AppIconCard
						key={appIcon.value}
						appIcon={appIcon}
						isSelected={selected === appIcon.value}
						onPress={() => handleSelect(appIcon)}
					/>
				))}
			</View>
		</View>
	)
}
