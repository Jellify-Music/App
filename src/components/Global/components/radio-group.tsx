import { createContext, useContext, type ReactNode } from 'react'
import { View } from 'nitro-ui-renderer'
import { spaceTokens, type SpaceToken } from '../../../theme/tokens'

interface RadioGroupContextValue {
	value: string | undefined
	onValueChange: ((value: string) => void) | undefined
}

const RadioGroupContext = createContext<RadioGroupContextValue>({
	value: undefined,
	onValueChange: undefined,
})

export const useRadioGroup = () => useContext(RadioGroupContext)

interface RadioGroupProps {
	value?: string | undefined
	onValueChange?: ((value: string) => void) | undefined
	gap?: SpaceToken | undefined
	children?: ReactNode
}

export default function RadioGroup({ value, onValueChange, gap, children }: RadioGroupProps) {
	return (
		<RadioGroupContext.Provider value={{ value, onValueChange }}>
			<View layout={{ gap: gap ? spaceTokens[gap] : undefined }}>{children}</View>
		</RadioGroupContext.Provider>
	)
}
