import { mock } from 'bun:test'
import * as androidPermissions from './mocks/app-androidpermissions'
import * as backHandler from './mocks/app-backhandler'
import * as deviceInfo from './mocks/app-deviceinfo'
import * as downloadStorage from './mocks/app-downloadstorage'
import * as imageCache from './mocks/app-imagecache'
import * as memoryWarning from './mocks/app-memorywarning'
import * as reducedMotion from './mocks/app-reducedmotion'
import * as sentryNative from './mocks/app-sentrynative'
import * as appState from './mocks/nitro-ui-app-state'
import netInfo from 'app-netinfo/mock'
import * as clipboard from './mocks/nitro-ui-clipboard'
import * as core from './mocks/nitro-ui-core'
import * as glass from './mocks/nitro-ui-glass'
import * as mmkv from './mocks/nitro-mmkv'
import * as player from './mocks/nitro-ui-player'
import * as renderer from './mocks/nitro-ui-renderer'
import * as rendererHybrids from './mocks/nitro-ui-renderer-hybrids'
import * as toasts from './mocks/nitro-ui-toasts'
import * as toastsDorisha from './mocks/nitro-ui-toasts-dorisha'

mock.module('app-androidpermissions', () => androidPermissions)
mock.module('app-backhandler', () => backHandler)
mock.module('app-deviceinfo', () => deviceInfo)
mock.module('app-downloadstorage', () => downloadStorage)
mock.module('app-imagecache', () => imageCache)
mock.module('app-memorywarning', () => memoryWarning)
mock.module('app-reducedmotion', () => reducedMotion)
mock.module('app-sentrynative', () => sentryNative)
mock.module('nitro-ui-app-state', () => appState)
mock.module('app-netinfo', () => ({ default: netInfo }))
mock.module('nitro-ui-clipboard', () => clipboard)
mock.module('nitro-ui-core', () => core)
mock.module('nitro-ui-glass', () => glass)
mock.module('nitro-mmkv', () => mmkv)
mock.module('nitro-ui-player', () => player)
mock.module('nitro-ui-renderer', () => renderer)
mock.module('nitro-ui-renderer/hybrids', () => rendererHybrids)
mock.module('nitro-ui-toasts', () => toasts)
mock.module('nitro-ui-toasts/dorisha', () => toastsDorisha)
