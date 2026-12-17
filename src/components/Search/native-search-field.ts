import { isLiquidGlassSupported } from 'nitro-ui-glass'

/**
 * On iOS 26 and later the Search tab is UIKit's search tab, whose search field sits in the tab bar
 * in place of the input at the top of the results, with "Search" as its placeholder.
 *
 * Parity deviation: https://github.com/Jellify-Music/Re-Jellify/issues/701
 * NitroUI has no search tab yet: https://github.com/Jellify-Music/Re-Jellify/issues/704
 */
export const usesNativeSearchField = isLiquidGlassSupported
