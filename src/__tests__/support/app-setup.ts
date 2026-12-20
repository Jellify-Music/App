/**
 * The setup the app's entry (`src/index.tsx` and `App`) does before anything renders, for tests
 * that run app code without rendering `App`: Dorisha's theme and fonts, and the toast presets
 * (`success`, `info`, `error`) that queuing, playlist and download actions show. Without the
 * presets, `toast.show` throws "Unknown toast preset", which fails the action that showed it.
 */
import '../../dorisha'
import configureJellifyToasts from '../../configs/styling/toast'

configureJellifyToasts()
