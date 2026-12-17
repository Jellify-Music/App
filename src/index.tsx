import { registerApp } from 'nitro-ui-renderer'
import './utils/logging/installGlobalErrorHandler'
import './dorisha'
import './utils/console-override'
import './utils/logging/sentry'
import './i18n'
import { Settings } from 'app-hapticpresets'
import { App } from './App'
import registerServices from './services'

registerServices()
Settings.enableSound(false)

registerApp(App)
