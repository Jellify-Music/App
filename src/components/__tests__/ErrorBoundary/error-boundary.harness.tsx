import { createRef, useState } from 'react'
import { describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { Text, View } from 'nitro-ui-renderer'
import ErrorBoundary from '../../ErrorBoundary'

let shouldThrow = true
let mounts = 0

function Child() {
	const [id] = useState(() => ++mounts)
	if (shouldThrow) throw new Error('boom')
	return (
		<View layout={{ flex: 1 }}>
			<Text>{`child ${id}`}</Text>
		</View>
	)
}

function Root({ boundary }: { boundary: React.RefObject<ErrorBoundary | null> }) {
	const [reloader, setReloader] = useState(0)
	return (
		<ErrorBoundary ref={boundary} reloader={reloader} onRetry={() => setReloader((r) => r + 1)}>
			<Child />
		</ErrorBoundary>
	)
}

describe('ErrorBoundary', () => {
	it('shows the fallback when a child throws and remounts children on retry', async () => {
		shouldThrow = true
		mounts = 0
		spyOn(console, 'error').mockImplementation(() => {})
		const boundary = createRef<ErrorBoundary>()
		await render(<Root boundary={boundary} />)
		await waitFor(() => expect(boundary.current?.state.hasError).toBe(true))
		expect(boundary.current?.state.error?.message).toBe('boom')

		shouldThrow = false
		const mountsBeforeRetry = mounts
		boundary.current?.handleRetry()
		await waitFor(() => expect(boundary.current?.state.hasError).toBe(false))
		await waitFor(() => expect(mounts).toBeGreaterThan(mountsBeforeRetry))
	})
})
