import {
	addBreadcrumb,
	addFetchInstrumentationHandler,
	applySdkMetadata,
	close,
	consoleIntegration,
	consoleLoggingIntegration,
	createStackParser,
	createTransport,
	dedupeIntegration,
	defineIntegration,
	functionToStringIntegration,
	getCurrentScope,
	getEnvelopeEndpointWithUrlEncodedAuth,
	initAndBind,
	linkedErrorsIntegration,
	makeDsn,
	severityLevelFromString,
} from '@sentry/core'
import { ServerRuntimeClient } from '@sentry/core/server'
import { AppState } from 'nitro-ui-app-state'
import { closeNativeSentry, fetchNativeScope, startNativeSentry } from 'app-sentrynative'
import type {
	BaseTransportOptions,
	Breadcrumb,
	Event,
	StackLineParserFn,
	Transport,
	TransportRequest,
} from '@sentry/core'
import { errorHandlersIntegration } from './errorHandlers'
import { GLITCHTIP_DSN, SENTRY_DIST, SENTRY_RELEASE } from '../../configs/config'
import { getSendMetricsSetting, useAppSettingsStore } from '../../stores/settings/app'

let started = false
let nativeStarted = false

type NavigationContainer = {
	addListener: (type: 'state', listener: () => void) => unknown
	getCurrentRoute: () => { name: string } | undefined
	isReady: () => boolean
}

let previousRouteName: string | undefined

export const navigationIntegration = {
	name: 'ReactNavigation',
	registerNavigationContainer(navigationContainer: NavigationContainer) {
		const record = () => {
			const routeName = navigationContainer.getCurrentRoute()?.name
			if (!routeName || routeName === previousRouteName) return
			addBreadcrumb({
				category: 'navigation',
				type: 'navigation',
				message: `Navigation to ${routeName}`,
				data: { from: previousRouteName, to: routeName },
			})
			getCurrentScope().setTransactionName(routeName)
			previousRouteName = routeName
		}
		navigationContainer.addListener('state', record)
		if (navigationContainer.isReady()) record()
	},
}

/**
 * Strips the server address and query string from HTTP breadcrumbs before sending them to Sentry.
 */
export const beforeBreadcrumb = (breadcrumb: Breadcrumb) => {
	if (
		(breadcrumb.category === 'xhr' || breadcrumb.category === 'fetch') &&
		typeof breadcrumb.data?.url === 'string'
	) {
		breadcrumb.data.url = breadcrumb.data.url.replace(/^[a-z]+:\/\/[^/]+/i, '').split('?')[0]
	}
	return breadcrumb
}

const hermesFrame = /^\s*at (?:(.+?) \()?(?:address at )?(.+?):(\d+):(\d+)\)?\s*$/

const hermesStackLineParser: StackLineParserFn = (line) => {
	const match = hermesFrame.exec(line)
	if (!match) return undefined
	return {
		function: match[1] ?? '?',
		filename: match[2],
		lineno: Number(match[3]),
		colno: Number(match[4]),
	}
}

const fetchBreadcrumbsIntegration = defineIntegration(() => ({
	name: 'FetchBreadcrumbs',
	setup(client) {
		client.registerCleanup(
			addFetchInstrumentationHandler((handlerData) => {
				if (!handlerData.endTimestamp) return
				const { method, url } = handlerData.fetchData
				addBreadcrumb(
					{
						category: 'fetch',
						type: 'http',
						level: handlerData.error ? 'error' : 'info',
						data: {
							method,
							url,
							status_code: handlerData.response?.status,
						},
					},
					{ input: handlerData.args, response: handlerData.response },
				)
			}),
		)
	},
}))

export const nativeContextIntegration = defineIntegration(() => ({
	name: 'NativeContext',
	async processEvent(event: Event) {
		if (!nativeStarted) return event
		try {
			const native = await fetchNativeScope()
			if (!native) return event

			const { release } = native
			if (release && !event.release) {
				event.release = `${release.id}@${release.version}+${release.build}`
			}
			if (release && !event.dist) event.dist = `${release.build}`
			if (!event.user && native.user) event.user = native.user
			const contexts = { ...native.contexts }
			contexts.app = {
				...contexts.app,
				in_foreground: AppState.currentState === 'active',
			}
			event.contexts = { ...contexts, ...event.contexts }
			event.contexts.app = { ...contexts.app, ...event.contexts?.app }
			if (native.tags) event.tags = { ...native.tags, ...event.tags }
			if (native.extra) event.extra = { ...native.extra, ...event.extra }
			if (native.fingerprint) {
				const fingerprint = event.fingerprint ?? []
				event.fingerprint = fingerprint.concat(
					native.fingerprint.filter((item) => !fingerprint.includes(item)),
				)
			}
			const level =
				typeof native.level === 'string' ? severityLevelFromString(native.level) : undefined
			if (!event.level && level) event.level = level
			if (!event.environment && native.environment) event.environment = native.environment
		} catch {
			return event
		}
		return event
	},
}))

const startNative = (environment: string) => {
	if (__DEV__ || nativeStarted) return
	try {
		nativeStarted = startNativeSentry({
			dsn: GLITCHTIP_DSN,
			environment,
			sendDefaultPii: false,
			enableAutoSessionTracking: false,
			enableCrashHandler: true,
			enableWatchdogTerminationTracking: true,
			attachStacktrace: true,
		})
	} catch {
		nativeStarted = false
	}
}

const stopNative = () => {
	if (!nativeStarted) return
	nativeStarted = false
	try {
		closeNativeSentry()
	} catch {
		nativeStarted = false
	}
}

const makeFetchTransport = (options: BaseTransportOptions): Transport =>
	createTransport(options, async (request: TransportRequest) => {
		const response = await fetch(options.url, {
			method: 'POST',
			body: request.body as string,
		})
		return {
			statusCode: response.status,
			headers: {
				'x-sentry-rate-limits': response.headers.get('X-Sentry-Rate-Limits'),
				'retry-after': response.headers.get('Retry-After'),
			},
		}
	})

const startSentry = () => {
	if (started || !GLITCHTIP_DSN) return

	const dsn = makeDsn(GLITCHTIP_DSN)
	if (!dsn) return
	started = true

	const environment = __DEV__ ? 'development' : 'production'
	startNative(environment)

	const options = {
		dsn: GLITCHTIP_DSN,
		environment,
		release: SENTRY_RELEASE,
		dist: SENTRY_DIST,
		tracesSampleRate: 0.01,
		sendDefaultPii: false,
		enableLogs: true,
		platform: 'javascript',
		stackParser: createStackParser([90, hermesStackLineParser]),
		transport: (transportOptions: Omit<BaseTransportOptions, 'url'>) =>
			makeFetchTransport({
				...transportOptions,
				url: getEnvelopeEndpointWithUrlEncodedAuth(dsn),
			}),
		// HTTP breadcrumbs record the full request URL - strip the server's address
		// and the query string (which can carry an api_key) so only the path is sent
		beforeBreadcrumb,
		integrations: [
			errorHandlersIntegration(),
			nativeContextIntegration(),
			navigationIntegration,
			functionToStringIntegration(),
			linkedErrorsIntegration(),
			dedupeIntegration(),
			consoleIntegration(),
			fetchBreadcrumbsIntegration(),
			// console.log is left out - it's too noisy to ship, but still lands in breadcrumbs
			consoleLoggingIntegration({ levels: ['info', 'warn', 'error'] }),
		],
	}
	applySdkMetadata(options, 'react-native')
	initAndBind(ServerRuntimeClient, options)
}

const stopSentry = async () => {
	if (!started) return
	started = false
	await close()
	stopNative()
}

const applyConsent = (sendMetrics: boolean) => {
	if (sendMetrics) startSentry()
	else void stopSentry()
}

/**
 * Starts crash reporting and logging only when the user has opted in via "Send Analytics",
 * and follows that setting for the rest of the session.
 */
export const initializeSentry = () => {
	applyConsent(getSendMetricsSetting())

	useAppSettingsStore.subscribe((state, previous) => {
		if (state.sendMetrics !== previous.sendMetrics) applyConsent(state.sendMetrics)
	})
}

// Auto-initialize when this module is imported, so errors while the rest of the app loads are caught
initializeSentry()
