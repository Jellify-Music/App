import { useEffect, useState } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View } from 'nitro-ui-renderer'

function Counter({ onChange }: { onChange: (count: number) => void }) {
	const [count, setCount] = useState(0)
	useEffect(() => {
		onChange(count)
		if (count < 2) setCount(count + 1)
	}, [count, onChange])
	return (
		<View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
			<Text>{`Count ${count}`}</Text>
		</View>
	)
}

describe('rendering', () => {
	it('commits a component and runs its effects and state updates', async () => {
		const onChange = fn()
		await render(<Counter onChange={onChange} />)
		await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(2))
		expect(onChange).toHaveBeenCalledTimes(3)
	})

	it('rerenders with new props', async () => {
		const first = fn()
		const second = fn()
		const view = await render(<Counter onChange={first} />)
		await waitFor(() => expect(first).toHaveBeenLastCalledWith(2))
		await view.rerender(<Counter onChange={second} />)
		await waitFor(() => expect(second).toHaveBeenCalled())
	})
})
