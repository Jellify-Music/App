import { createNavigationContainerRef } from '@react-navigation/core'
import type { StackNavigationOptions } from 'nitro-ui-navigation'
import useFont from '../hooks/use-font'
import type { RootStackParamList } from './types'

const navigationRef = createNavigationContainerRef<RootStackParamList>()

export function useStackScreenOptions(): StackNavigationOptions {
	const font = useFont(600)

	return {
		headerTitleAlign: 'center',
		headerTitleStyle: {
			font,
		},
		headerBackTitleStyle: {
			font,
		},
	}
}

export default navigationRef
