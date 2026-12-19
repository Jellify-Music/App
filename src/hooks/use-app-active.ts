import { useAppState } from 'nitro-ui-app-state'

export default function useIsAppActive() {
	return useAppState() === 'active'
}
