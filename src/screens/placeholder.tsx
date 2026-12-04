import { Text, useColorScheme, View } from 'nitro-ui-renderer'

/**
 * A screen another issue owns, shown by name until it is ported.
 */
export default function placeholderScreen(name: string) {
	function PlaceholderScreen() {
		const isDarkMode = useColorScheme() === 'dark'
		return (
			<View
				testID={`placeholder-${name}`}
				layout={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
				<Text color={isDarkMode ? 'white' : 'black'}>{name}</Text>
			</View>
		)
	}
	return PlaceholderScreen
}
