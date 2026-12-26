import { useEffect, useState } from 'react'
import { hasSdCard } from '../../services/storage/downloads'
import useIsAppActive from '../use-app-active'

/** Whether an SD card is in the device, checked again when the app returns to the foreground. */
export default function useHasSdCard(): boolean {
	const isActive = useIsAppActive()
	const [available, setAvailable] = useState(hasSdCard)

	useEffect(() => {
		if (isActive) setAvailable(hasSdCard())
	}, [isActive])

	return available
}
