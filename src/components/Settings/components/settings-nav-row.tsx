import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import NavRow, { type NavRowProps } from '../../Global/components/nav-row'
import type { SettingsStackParamList } from '../../../screens/Settings/types'
import type { NativeStackNavigationProp } from '../../../screens/types'

interface SettingsNavRowProps extends Omit<NavRowProps, 'onPress'> {
	route: keyof SettingsStackParamList
}

export default function SettingsNavRow({
	route,
	...props
}: SettingsNavRowProps): React.JSX.Element {
	const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	return <NavRow {...props} onPress={() => navigation.navigate(route)} />
}
