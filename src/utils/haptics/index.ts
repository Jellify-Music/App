import { Haptics } from '../../configs/haptics.config'

/**
 * Runs a haptic feedback pattern.
 *
 * @param haptic The {@link Haptics} to use
 */
export const applyHapticFeedback = (haptic: keyof typeof Haptics) => Haptics[haptic]()
