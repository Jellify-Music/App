import { useEffect, type RefObject } from 'react'
import type { TextInputRef } from 'nitro-ui-renderer'
import type { NavigationProp } from '@react-navigation/core'
import type TabParamList from '../../screens/Tabs/types'
import type { NativeStackNavigationProp } from '../../screens/types'
import type SearchParamList from '../../screens/Search/types'
import { applyHapticFeedback } from '../../utils/haptics'

type TabNavigation = NavigationProp<
	TabParamList,
	keyof TabParamList,
	undefined,
	never,
	{},
	{ tabPress: { data: undefined; canPreventDefault: true } }
>

export type InputRefObject = RefObject<TextInputRef | null>

interface UseSearchInputParams {
	inputRef: InputRefObject
	navigation: Pick<NativeStackNavigationProp<SearchParamList>, 'getParent' | 'isFocused'>
}

/**
 * Hook to handle search input gestures, namely focusing the input when the search tab is pressed
 * while already on the search screen.
 *
 * The listener is attached to the parent tab navigator to catch tab press events.
 *
 * @param param0 The parameters for the hook, including the input reference and navigation object.
 */
export const useSearchInputGesture = ({ inputRef, navigation }: UseSearchInputParams) => {
	useEffect(() => {
		const tabNavigation = navigation.getParent<TabNavigation>()
		return tabNavigation?.addListener('tabPress', () => tabPressHandler(inputRef, navigation))
	}, [inputRef, navigation])
}

/**
 * Handles the tab press event for the search tab, focusing the input if the search screen is already focused.
 *
 * @param inputRef The reference to the search input element.
 * @param navigation The navigation object for the search screen.
 */
function tabPressHandler(
	inputRef: InputRefObject,
	navigation: Pick<NativeStackNavigationProp<SearchParamList>, 'isFocused'>,
) {
	if (navigation.isFocused()) {
		applyHapticFeedback('info')
		inputRef.current?.focus()
	}
}
