/**
 * The appearance setting for the app, which can either match the system setting or be a specific display mode.
 */
export type Appearance = 'system' | DisplayMode

/**
 * The specific display mode for the app, which can be light, dark, or OLED.
 */
export type DisplayMode = 'light' | 'dark' | 'oled'

/**
 * The available color presets for Jellify's theme.
 */
export type ColorPreset = 'haze' | 'ocean' | 'forest' | 'sunset' | 'peanut'
