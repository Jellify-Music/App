import registerNitroPlayer from './player'
import registerAutoService from './auto'
import { configureDownloadManager } from './storage'
import { removeOldCopies } from './storage/move-downloads'
import registerCast from './cast'

/**
 * Registers all necessary services for the app, including:
 * - Nitro Player
 * - Download Manager (from Nitro Player)
 * - Auto Service (CarPlay on iOS, Android Auto on Android)
 */
export default function registerServices() {
	registerNitroPlayer()
	registerCast()
	configureDownloadManager()
	removeOldCopies().catch((error) => console.warn('Could not delete old copies', error))
	registerAutoService()
}
