import { beforeEach, describe, expect, test } from 'bun:test'
import { createSheetMachine, type SheetSync } from '../../../Global/utils/sheet-machine'

const SCREEN = 800
const OPEN_AT = 100
const SLIDE_MS = 500

let open = false
let hidden = false
let position = SCREEN
let moves: { to: number; velocityY: number }[] = []
let timers: { at: number; run: () => void; live: boolean }[] = []
let clock = 0

const advance = (ms: number) => {
	clock += ms
	for (const timer of timers) {
		if (timer.live && timer.at <= clock) {
			timer.live = false
			timer.run()
		}
	}
}

const host = {
	isOpen: () => open,
	jumpTo: (to: number) => {
		position = to
	},
	moveTo: (to: number, velocityY: number) => {
		moves.push({ to, velocityY })
		position = to
		return SLIDE_MS
	},
	hide: () => {
		hidden = true
	},
	after: (ms: number, run: () => void) => {
		const timer = { at: clock + ms, run, live: true }
		timers.push(timer)
		return () => {
			timer.live = false
		}
	},
}

const make = () => {
	const machine = createSheetMachine(host)
	const sync = (next: Partial<SheetSync> = {}) => {
		open = next.open ?? open
		hidden = false
		machine.sync({
			open,
			measured: true,
			screenSize: SCREEN,
			openPosition: OPEN_AT,
			...next,
		})
	}
	return { machine, sync }
}

const presented = () => position === OPEN_AT && !hidden

beforeEach(() => {
	open = false
	hidden = false
	position = SCREEN
	moves = []
	timers = []
	clock = 0
})

describe('sheet machine', () => {
	test('opens, closes and hides after the slide', () => {
		const { sync } = make()
		sync({ open: true })
		expect(position).toBe(OPEN_AT)
		sync({ open: false })
		expect(position).toBe(SCREEN)
		expect(hidden).toBe(false)
		advance(SLIDE_MS)
		expect(hidden).toBe(true)
	})

	test('a drag cancelled mid-way does not block the next open', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		position = 400
		sync({ open: false })
		advance(SLIDE_MS)
		expect(hidden).toBe(true)
		sync({ open: true })
		expect(presented()).toBe(true)
	})

	test('a drag that never reports its end does not block the next open', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		sync({ open: false })
		advance(SLIDE_MS)
		expect(hidden).toBe(true)
		position = SCREEN
		sync({ open: true })
		expect(presented()).toBe(true)
	})

	test('a drag cancelled while closing does not block the next open', () => {
		const { machine, sync } = make()
		sync({ open: true })
		sync({ open: false })
		machine.dragStart()
		sync({ open: true })
		expect(presented()).toBe(true)
	})

	test('a drag that ends after the sheet closed does not pull it back open', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		sync({ open: false })
		moves = []
		expect(machine.dragEnd()).toBe(false)
		expect(moves).toEqual([])
	})

	test('a drag that ends after the sheet closed and reopened settles it', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		sync({ open: false })
		sync({ open: true })
		expect(machine.dragEnd()).toBe(true)
	})

	test('a drag within the same open state holds back syncs until it ends', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		moves = []
		sync({ openPosition: 50 })
		expect(moves).toEqual([])
		expect(machine.dragEnd()).toBe(true)
		sync({ openPosition: 50 })
		expect(moves).toEqual([{ to: 50, velocityY: 0 }])
	})

	test('opening during the hide timer cancels the hide even mid-drag', () => {
		const { machine, sync } = make()
		sync({ open: true })
		sync({ open: false })
		machine.dragStart()
		sync({ open: true })
		advance(SLIDE_MS * 2)
		expect(hidden).toBe(false)
		expect(presented()).toBe(true)
	})

	test('opening during the hide timer before the sheet is measured cancels the hide', () => {
		const { sync } = make()
		sync({ open: true })
		sync({ open: false })
		sync({ open: true, measured: false })
		advance(SLIDE_MS * 2)
		expect(hidden).toBe(false)
		sync({ measured: true })
		expect(presented()).toBe(true)
	})

	test('a hide timer that fires while the sheet is open does nothing', () => {
		const { sync } = make()
		sync({ open: true })
		sync({ open: false })
		open = true
		advance(SLIDE_MS)
		expect(hidden).toBe(false)
	})

	test('opening while the close animation runs slides back up', () => {
		const { sync } = make()
		sync({ open: true })
		sync({ open: false })
		advance(SLIDE_MS / 2)
		sync({ open: true })
		advance(SLIDE_MS * 2)
		expect(hidden).toBe(false)
		expect(presented()).toBe(true)
	})

	test('opening when the frame is not measured waits, then opens once measured', () => {
		const { sync } = make()
		sync({ open: true, measured: false })
		expect(moves).toEqual([])
		sync({ measured: true })
		expect(presented()).toBe(true)
	})

	test('syncing an open sheet twice keeps it open', () => {
		const { sync } = make()
		sync({ open: true })
		sync({ open: true })
		expect(presented()).toBe(true)
		expect(timers.every((timer) => !timer.live)).toBe(true)
	})

	test('rapid open and close ends in the last requested state', () => {
		const { sync } = make()
		for (let i = 0; i < 5; i++) {
			sync({ open: true })
			advance(30)
			sync({ open: false })
			advance(30)
		}
		sync({ open: true })
		advance(SLIDE_MS * 2)
		expect(presented()).toBe(true)
		sync({ open: false })
		advance(SLIDE_MS)
		expect(hidden).toBe(true)
	})

	test('a closed sheet that was never shown stays hidden', () => {
		const { sync } = make()
		sync({ open: false })
		expect(moves).toEqual([])
		expect(timers).toEqual([])
	})

	test('dispose cancels a pending hide', () => {
		const { machine, sync } = make()
		sync({ open: true })
		sync({ open: false })
		machine.dispose()
		advance(SLIDE_MS)
		expect(hidden).toBe(false)
	})

	test('the release velocity is used once for the close slide', () => {
		const { machine, sync } = make()
		sync({ open: true })
		machine.dragStart()
		machine.dragEnd()
		machine.releaseVelocity(900)
		sync({ open: false })
		expect(moves[moves.length - 1]).toEqual({ to: SCREEN, velocityY: 900 })
		advance(SLIDE_MS)
		sync({ open: true })
		sync({ open: false })
		expect(moves[moves.length - 1]).toEqual({ to: SCREEN, velocityY: 0 })
	})
})
