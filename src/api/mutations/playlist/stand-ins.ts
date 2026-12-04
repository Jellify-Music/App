export const refreshAndroidAutoLibrary = (): void => {}

export const refreshCarPlayLibrary = (_templateId?: string): void => {}

export const showToast = (_toast: { type: 'success'; text1: string; text2: string }): void => {}

export const navigationRef = { goBack: (): void => {} }

export const useLibraryStackNavigation = () => navigationRef
