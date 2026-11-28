import type { ReactNode } from 'react'

/**
 * react-native-text-ticker renders its children up to three times (a static copy used for
 * measuring plus one or two animated copies), which breaks getByText queries. In tests we
 * only care about the content, so render the children once inside a plain Text.
 */
jest.mock('react-native-text-ticker', () => {
	const { createElement } = jest.requireActual('react')
	const { Text } = jest.requireActual('react-native')
	const TextTicker = ({ children, ...props }: { children?: ReactNode }) =>
		createElement(Text, { ...props, numberOfLines: 1 }, children)
	return { __esModule: true, default: TextTicker }
})
