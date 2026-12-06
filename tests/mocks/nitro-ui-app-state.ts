export const AppState = {
	currentState: 'active' as 'active' | 'inactive' | 'background',
	addEventListener: () => ({ remove: () => {} }),
}

export const useAppState = () => AppState.currentState
