import { useDisplayMode } from 'dorisha/theme'

/**
 * A hook that returns whether the user is
 * running Jellify under a light mode configuration, be it
 * configured at the app level or at the system level
 *
 * App level settings will _always_ override the system level
 * settings
 */
export default function useIsLightMode() {
	return useDisplayMode() === 'light'
}
