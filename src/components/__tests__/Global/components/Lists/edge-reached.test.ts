import { describe, expect, mock, test } from 'bun:test'
import {
	createEdgeReachedTracker,
	type EdgeReachedOptions,
} from '../../../../Global/components/Lists/edge-reached'

const setup = (overrides: Partial<EdgeReachedOptions> = {}) => {
	const options: EdgeReachedOptions = {
		dataLength: 10,
		onStartReached: mock(),
		onEndReached: mock(),
		...overrides,
	}
	const track = createEdgeReachedTracker(() => options)
	const scroll = (offset: number, contentLength = 2000, viewportLength = 500) =>
		track({ offset, contentLength, viewportLength })
	return { options, scroll }
}

describe('edge reached tracker', () => {
	test('fires start once at the top and end once within half a viewport of the end', () => {
		const { options, scroll } = setup()
		scroll(0)
		scroll(10)
		expect(options.onStartReached).toHaveBeenCalledTimes(1)
		expect(options.onEndReached).not.toHaveBeenCalled()
		scroll(1200)
		scroll(1260)
		expect(options.onEndReached).toHaveBeenCalledTimes(1)
		expect(options.onEndReached).toHaveBeenCalledWith({ distanceFromEnd: 240 })
	})

	test('fires again after leaving the threshold', () => {
		const { options, scroll } = setup()
		scroll(1300)
		scroll(600)
		scroll(1300)
		expect(options.onEndReached).toHaveBeenCalledTimes(2)
	})

	test('fires again within the threshold once the data length changes', () => {
		const { options, scroll } = setup()
		scroll(1300)
		options.dataLength = 20
		scroll(1300)
		scroll(1300)
		expect(options.onEndReached).toHaveBeenCalledTimes(2)
	})

	test('treats content shorter than the viewport as at the end', () => {
		const { options, scroll } = setup()
		scroll(0, 300)
		expect(options.onEndReached).toHaveBeenCalledTimes(1)
	})

	test('honours custom thresholds', () => {
		const { options, scroll } = setup({
			onEndReachedThreshold: 0.1,
			onStartReachedThreshold: 0,
		})
		scroll(10)
		scroll(1440)
		expect(options.onStartReached).not.toHaveBeenCalled()
		expect(options.onEndReached).not.toHaveBeenCalled()
		scroll(1460)
		expect(options.onEndReached).toHaveBeenCalledTimes(1)
	})

	test('ignores events before any content is laid out', () => {
		const { options, scroll } = setup()
		scroll(0, 0)
		expect(options.onEndReached).not.toHaveBeenCalled()
		scroll(0, 300)
		expect(options.onEndReached).toHaveBeenCalledTimes(1)
	})

	test('re-arms after the data empties', () => {
		const { options, scroll } = setup()
		scroll(0, 300)
		options.dataLength = 0
		scroll(0, 0)
		options.dataLength = 10
		scroll(0, 300)
		expect(options.onEndReached).toHaveBeenCalledTimes(2)
	})

	test('stays silent with no data or no viewport', () => {
		const { options, scroll } = setup({ dataLength: 0 })
		scroll(0, 0)
		options.dataLength = 5
		scroll(0, 0, 0)
		expect(options.onStartReached).not.toHaveBeenCalled()
		expect(options.onEndReached).not.toHaveBeenCalled()
	})
})
