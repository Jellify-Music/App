import './i18n'
import { Settings } from 'app-hapticpresets'
import { registerApp } from 'nitro-ui-renderer'
import { App } from './App'
import registerNitroPlayer from './services/player'

registerNitroPlayer()
Settings.enableSound(false)

registerApp(App)
