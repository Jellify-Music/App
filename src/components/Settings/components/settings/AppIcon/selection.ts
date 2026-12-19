import { APP_ICONS } from '../../../../../configs/styling/icon'
import type { AppIconConfig, AppIconValue } from '../../../../../types/Artwork/icon'

export const findActiveIcon = (nativeName: string): AppIconValue | undefined =>
	APP_ICONS.find((appIcon) => appIcon.nativeName === nativeName)?.value

export interface AppIconSelectionHandlers {
	setSelected: (value: AppIconValue) => void
	setIcon: (nativeName: string) => Promise<void>
	onSuccess: () => void
	onError: (error: unknown) => void
}

export function selectAppIcon(
	appIcon: AppIconConfig,
	selected: AppIconValue,
	{ setSelected, setIcon, onSuccess, onError }: AppIconSelectionHandlers,
): Promise<void> | undefined {
	if (appIcon.value === selected) return undefined

	setSelected(appIcon.value)

	return setIcon(appIcon.nativeName).then(onSuccess, (error) => {
		onError(error)
		setSelected(selected)
	})
}
