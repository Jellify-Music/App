import { toast } from 'nitro-ui-toasts'

import { formatBytes } from '../formatting/bytes'
import i18n from '../../i18n'

export const useDeletionToast = () => (message: string, freedBytes: number) => {
	toast.show({
		preset: 'success',
		title: message,
		message: i18n.t('storage.freed', { size: formatBytes(freedBytes) }),
	})
}
