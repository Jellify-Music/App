import { AppIcon } from './AppIcon.nitro'

const appIcon = new AppIcon()

export const getActiveIcon = (): Promise<string> => appIcon.getActiveIcon()

export const setIcon = (name: string): Promise<void> => appIcon.setIcon(name)
