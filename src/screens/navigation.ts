import { createNavigationContainerRef } from '@react-navigation/core'
import type { StackNavigationOptions } from 'nitro-ui-navigation'
import type { RootStackParamList } from './types'

const navigationRef = createNavigationContainerRef<RootStackParamList>()

// TODO(#213): centred Figtree-Bold header and back titles.
export const stackScreenOptions: StackNavigationOptions = {}

export default navigationRef
