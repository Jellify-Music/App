import registerNitroPlayer from './player'
import { configureDownloadManager } from './storage'

/**
 * Registers all necessary services for the app, including:
 * - Nitro Player
 * - Download Manager (from Nitro Player)
 */
export default function registerServices() {
	registerNitroPlayer()
	configureDownloadManager()
}
