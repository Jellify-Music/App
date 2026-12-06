import { describe, expect, mock, test } from 'bun:test'
import { createPanMachine, type PanOptions } from '../../gestures/pan'
import { GestureGroup } from '../../gestures/arbiter'

const at = (translationX: number, translationY = 0, velocityX = 0) => ({
	translationX,
	translationY,
	velocityX,
	velocityY: 0,
	x: 0,
	y: 0,
})

const rowOptions = () => ({
	activeOffsetX: [-15, 15] as [number, number],
	failOffsetY: [-8, 8] as [number, number],
	onBegin: mock(),
	onActivate: mock(),
	onUpdate: mock(),
	onDeactivate: mock(),
	onFinalize: mock(),
})

const machine = (options: PanOptions) => createPanMachine(() => options)

describe('pan machine', () => {
	test('activates only after the horizontal offset', () => {
		const o = rowOptions()
		const m = machine(o)
		m.handle('began', at(11))
		expect(o.onBegin).toHaveBeenCalledTimes(1)
		expect(o.onActivate).not.toHaveBeenCalled()
		m.handle('changed', at(16))
		expect(o.onActivate).toHaveBeenCalledTimes(1)
		m.handle('changed', at(40))
		expect(o.onUpdate).toHaveBeenCalledTimes(2)
		expect(o.onUpdate).toHaveBeenLastCalledWith(at(40))
		m.handle('ended', at(40, 0, 900))
		expect(o.onDeactivate).toHaveBeenCalledWith({ ...at(40, 0, 900), canceled: false })
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(40, 0, 900), canceled: false })
	})

	test('fails when vertical movement passes the fail offset first', () => {
		const o = rowOptions()
		const m = machine(o)
		m.handle('began', at(2, 9))
		m.handle('changed', at(30, 9))
		expect(o.onActivate).not.toHaveBeenCalled()
		m.handle('ended', at(30, 9))
		expect(o.onDeactivate).not.toHaveBeenCalled()
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(30, 9), canceled: true })
	})

	test('fails when one move crosses both the fail and activation offsets', () => {
		const o = rowOptions()
		const m = machine(o)
		m.handle('began', at(16, 9))
		expect(o.onActivate).not.toHaveBeenCalled()
		m.handle('ended', at(16, 9))
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(16, 9), canceled: true })
	})

	test('offsets are strict bounds', () => {
		const o = rowOptions()
		const m = machine(o)
		m.handle('began', at(15, 8))
		expect(o.onActivate).not.toHaveBeenCalled()
		m.handle('changed', at(15.5, 8))
		expect(o.onActivate).toHaveBeenCalledTimes(1)
	})

	test('cancelled native gesture reports canceled', () => {
		const o = rowOptions()
		const m = machine(o)
		m.handle('began', at(0))
		m.handle('changed', at(20))
		m.handle('cancelled', at(20))
		expect(o.onDeactivate).toHaveBeenCalledWith({ ...at(20), canceled: true })
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(20), canceled: true })
	})

	test('native begin requires the dominant axis of the activation offset', () => {
		const m = machine(rowOptions())
		expect(m.shouldBegin(at(12, 3))).toBe(true)
		expect(m.shouldBegin(at(3, 12))).toBe(false)
		expect(machine({}).shouldBegin(at(0, 12))).toBe(true)
		expect(machine({ enabled: false }).shouldBegin(at(12, 0))).toBe(false)
	})

	test('native begin is refused once a fail offset is already passed', () => {
		const down = machine({ activeOffsetY: [-10, 10], failOffsetY: [-1, Infinity] })
		expect(down.shouldBegin(at(0, 12))).toBe(true)
		expect(down.shouldBegin(at(0, -12))).toBe(false)
		expect(
			machine({ activeOffsetY: [-10, 10], failOffsetX: [-5, 5] }).shouldBegin(at(6, 12)),
		).toBe(false)
	})

	test('without offsets it activates immediately', () => {
		const o = { onActivate: mock(), onUpdate: mock() }
		machine(o).handle('began', at(0))
		expect(o.onActivate).toHaveBeenCalledTimes(1)
	})

	test('loses to a competing gesture that already won', () => {
		const o = rowOptions()
		const m = machine(o)
		const other = machine({})
		new GestureGroup('competing', [m.leaf, other.leaf])
		other.handle('began', at(0))
		m.handle('began', at(0))
		m.handle('changed', at(30))
		expect(o.onActivate).not.toHaveBeenCalled()
		m.handle('ended', at(30))
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(30), canceled: true })
	})

	test('is cancelled when a rival activates', () => {
		const o = rowOptions()
		const m = machine(o)
		const other = machine({})
		new GestureGroup('competing', [m.leaf, other.leaf])
		m.handle('began', at(0))
		other.handle('began', at(0))
		expect(o.onFinalize).toHaveBeenCalledWith({ ...at(0), canceled: true })
		m.handle('changed', at(30))
		expect(o.onActivate).not.toHaveBeenCalled()
	})
})
