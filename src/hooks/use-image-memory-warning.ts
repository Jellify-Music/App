import { useEffect } from 'react'
import { addMemoryWarningListener } from 'app-memorywarning'
import { clearImageMemoryCache } from '../services/storage/images'

/**
 * Releases decoded images from memory when the OS reports memory pressure
 */
export default function useImageMemoryWarning() {
	useEffect(() => addMemoryWarningListener(() => clearImageMemoryCache()), [])
}
