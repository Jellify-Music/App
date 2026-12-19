import {
	addExceptionMechanism,
	captureException,
	debug,
	defineIntegration,
	getClient,
	getCurrentScope,
} from '@sentry/core'
import { getSendMetricsSetting } from '../../stores/settings/app'

type PromiseRejectionTracker = {
	enablePromiseRejectionTracker?: (options: {
		allRejections: boolean
		onUnhandled: (id: number, error: unknown) => void
		onHandled: (id: number) => void
	}) => void
	hasPromise?: () => boolean
}

type GlobalErrorHandler = (error: unknown, isFatal?: boolean) => void

type ErrorUtilsLike = {
	getGlobalHandler?: () => GlobalErrorHandler
	setGlobalHandler: (handler: GlobalErrorHandler) => void
}

const isErrorLike = (value: unknown): value is { stack: string } =>
	value !== null &&
	typeof value === 'object' &&
	'stack' in value &&
	typeof (value as { stack: unknown }).stack === 'string'

const createSyntheticError = () => new Error()

export const handleUnhandledRejection = (id: number, error: unknown) => {
	if (__DEV__) {
		debug.warn(`Possible Unhandled Promise Rejection (id: ${id}):\n${String(error)}`)
	}
	if (!getSendMetricsSetting()) return

	captureException(error, {
		data: { id },
		originalException: error,
		syntheticException: isErrorLike(error) ? undefined : createSyntheticError(),
		mechanism: { handled: true, type: 'onunhandledrejection' },
	})
}

const handleRejectionHandled = (id: number) => {
	if (__DEV__) {
		debug.warn(
			`Promise Rejection Handled (id: ${id})\n` +
				'This means you can ignore any previous messages of the form ' +
				`"Possible Unhandled Promise Rejection (id: ${id}):"`,
		)
	}
}

export const setupUnhandledRejectionsTracking = (
	hermes: PromiseRejectionTracker | undefined,
	onUnhandled: (id: number, error: unknown) => void = handleUnhandledRejection,
) => {
	try {
		if (hermes?.enablePromiseRejectionTracker && hermes.hasPromise?.()) {
			hermes.enablePromiseRejectionTracker({
				allRejections: true,
				onUnhandled,
				onHandled: handleRejectionHandled,
			})
			debug.log('Unhandled promise rejections will be caught by Sentry.')
		}
	} catch {
		debug.warn('Failed to set up promise rejection tracking.')
	}
}

export const setupErrorUtilsGlobalHandler = (errorUtils: ErrorUtilsLike | undefined) => {
	if (!errorUtils) {
		debug.warn('ErrorUtils not found.')
		return
	}

	let handlingFatal = false
	const defaultHandler = errorUtils.getGlobalHandler?.()

	const handleError = async (error: unknown, isFatal: boolean | undefined) => {
		const shouldHandleFatal = isFatal && !__DEV__
		if (shouldHandleFatal) {
			if (handlingFatal) {
				debug.log('Encountered multiple fatals in a row. The latest:', error)
				return
			}
			handlingFatal = true
		}

		const client = getClient()
		if (!client || !getSendMetricsSetting()) {
			defaultHandler?.(error, isFatal)
			if (shouldHandleFatal) handlingFatal = false
			return
		}

		const hint = {
			originalException: error,
			attachments: getCurrentScope().getScopeData().attachments,
		}
		const event = await client.eventFromException(error, hint)
		if (isFatal) {
			event.level = 'fatal'
			addExceptionMechanism(event, { handled: false, type: 'onerror' })
		} else {
			event.level = 'error'
			addExceptionMechanism(event, { handled: true, type: 'generic' })
		}
		client.captureEvent(event, hint)

		if (__DEV__) {
			defaultHandler?.(error, isFatal)
			return
		}

		const release = () => {
			defaultHandler?.(error, isFatal)
			if (shouldHandleFatal) handlingFatal = false
		}
		void client.flush(2000).then(release, release)
	}

	errorUtils.setGlobalHandler((error, isFatal) => {
		void handleError(error, isFatal)
	})
}

export const errorHandlersIntegration = defineIntegration(() => ({
	name: 'ReactNativeErrorHandlers',
	setupOnce() {
		const globals = globalThis as {
			HermesInternal?: PromiseRejectionTracker
			ErrorUtils?: ErrorUtilsLike
		}
		setupUnhandledRejectionsTracking(globals.HermesInternal)
		setupErrorUtilsGlobalHandler(globals.ErrorUtils)
	},
}))
