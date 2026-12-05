import { registerApp } from 'nitro-ui-renderer'
import './utils/console-override'
import './utils/logging/sentry'
import './i18n'
import { Settings } from 'app-hapticpresets'
import { App } from './App'
import registerNitroPlayer from './services/player'

registerNitroPlayer()
Settings.enableSound(false)

registerApp(App)
