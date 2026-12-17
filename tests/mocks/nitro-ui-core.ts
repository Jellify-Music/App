export const Platform = {
	OS: 'ios' as 'ios' | 'android',
	select: <T>(specifics: { ios?: T; android?: T; default?: T }) =>
		specifics[Platform.OS] ?? specifics.default,
}

export const Linking = {
	openURL: async (_url: string) => {},
	canOpenURL: async (_url: string) => true,
}
