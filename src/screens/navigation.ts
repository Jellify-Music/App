import { createNavigationContainerRef } from '@react-navigation/core'
import type { StackNavigationOptions } from 'nitro-ui-navigation'
import FigtreeBold from '../../assets/fonts/Figtree-Bold.otf'
import type { RootStackParamList } from './types'

const navigationRef = createNavigationContainerRef<RootStackParamList>()

export const stackScreenOptions: StackNavigationOptions = {
	headerTitleAlign: 'center',
	headerTitleStyle: {
		font: FigtreeBold,
	},
	headerBackTitleStyle: {
		font: FigtreeBold,
	},
}

export default navigationRef
