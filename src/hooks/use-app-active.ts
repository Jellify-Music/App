import { useAppState } from 'nitro-ui-app-state'

export default function useAppActive() {
	return useAppState() === 'active'
}
