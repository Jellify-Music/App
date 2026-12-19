import { useEffect, useInsertionEffect, useRef } from 'react'
import { BackHandler } from './BackHandler.nitro'

export function useBackHandler(enabled: boolean, onBack: () => void) {
	const latest = useRef(onBack)
	useInsertionEffect(() => {
		latest.current = onBack
	})
	useEffect(() => {
		if (!enabled) return
		const registration = { handler: new BackHandler(), listener: () => latest.current() }
		registration.handler.setHandler(registration.listener)
		return () => registration.handler.setHandler(undefined)
	}, [enabled])
}
