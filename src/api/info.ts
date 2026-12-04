import { Jellyfin } from '@jellyfin/sdk'
import { getDeviceNameSync, getUniqueIdSync } from 'app-deviceinfo'
import pkg from '../../package.json'
import { capitalize } from 'lodash'

/**
 * Client object that represents Jellify on the Jellyfin server.
 */
export const JellyfinInfo: Jellyfin = new Jellyfin({
	clientInfo: {
		name: capitalize(pkg.name),
		version: pkg.version,
	},
	deviceInfo: {
		name: getDeviceNameSync(),
		id: getUniqueIdSync(),
	},
})
