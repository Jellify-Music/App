import useDownloadMoveStore from '../../stores/downloads/move'
import { useEffect, useState } from 'react'
import { hasSdCard } from '../../services/storage/downloads'
import useIsAppActive from '../use-app-active'

/** Whether an SD card is in the device, checked again when the app returns to the foreground. */
export default function useHasSdCard(): boolean {
	const isActive = useIsAppActive()
	// A move can fail because the card went while the app was open
	const moving = useDownloadMoveStore((state) => !!state.progress)
	const [available, setAvailable] = useState(hasSdCard)

	useEffect(() => {
		if (isActive) setAvailable(hasSdCard())
	}, [isActive, moving])

	return available
}
