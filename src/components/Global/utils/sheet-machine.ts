export type SheetMachineHost = {
	isOpen: () => boolean
	jumpTo: (position: number) => void
	/** Starts the slide and returns its duration in milliseconds. */
	moveTo: (position: number, velocityY: number) => number
	hide: () => void
	after: (ms: number, callback: () => void) => () => void
}

export type SheetSync = {
	open: boolean
	measured: boolean
	screenSize: number
	openPosition: number
}

/**
 * Open and close of a sheet. A drag only holds back a sync while the sheet is still in the state
 * the drag began in, and the hide timer never hides an open sheet, so no sequence of drags, opens
 * and closes leaves an open sheet unpresented.
 */
export const createSheetMachine = (host: SheetMachineHost) => {
	let shown = false
	let dragOpen: boolean | undefined
	let cancelHide: (() => void) | undefined
	let releaseVelocity = 0

	const clearHide = () => {
		cancelHide?.()
		cancelHide = undefined
	}

	return {
		sync({ open, measured, screenSize, openPosition }: SheetSync) {
			if (open) clearHide()
			if (!measured) return
			if (dragOpen !== undefined) {
				if (dragOpen === open) return
				dragOpen = undefined
			}
			clearHide()
			if (open) {
				if (!shown) {
					shown = true
					host.jumpTo(screenSize)
				}
				host.moveTo(openPosition, 0)
				return
			}
			if (!shown) return
			const duration = host.moveTo(screenSize, releaseVelocity)
			releaseVelocity = 0
			cancelHide = host.after(duration, () => {
				cancelHide = undefined
				if (host.isOpen()) return
				shown = false
				dragOpen = undefined
				host.hide()
			})
		},
		dragStart() {
			dragOpen = host.isOpen()
		},
		/** Whether the sheet is open, so the released drag settles at a snap point. */
		dragEnd() {
			dragOpen = undefined
			return host.isOpen()
		},
		settle(position: number, velocityY: number) {
			host.moveTo(position, velocityY)
		},
		releaseVelocity(velocityY: number) {
			releaseVelocity = velocityY
		},
		dispose() {
			clearHide()
		},
	}
}
