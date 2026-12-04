import './i18n'
import { Settings } from 'app-hapticpresets'
import { registerApp } from 'nitro-ui-renderer'
import { App } from './App'

Settings.enableSound(false)

registerApp(App)
