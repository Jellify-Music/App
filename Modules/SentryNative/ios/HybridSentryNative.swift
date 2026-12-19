import Foundation
import UIKit
internal import NitroModules
internal import Sentry

final class HybridSentryNative: HybridSentryNativeSpec {
  private var sessionTracking = false

  func start(options: SentryNativeOptions) throws -> Bool {
    let dsn = options.dsn.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !dsn.isEmpty else { return false }

    sessionTracking = options.enableAutoSessionTracking
    SentrySDK.start { sentryOptions in
      sentryOptions.dsn = dsn
      sentryOptions.environment = options.environment
      sentryOptions.sendDefaultPii = options.sendDefaultPii
      sentryOptions.enableAutoSessionTracking = options.enableAutoSessionTracking
      sentryOptions.enableCrashHandler = options.enableCrashHandler
      sentryOptions.enableWatchdogTerminationTracking = options.enableWatchdogTerminationTracking
      sentryOptions.attachStacktrace = options.attachStacktrace
      sentryOptions.enableCaptureFailedRequests = false
      sentryOptions.tracesSampleRate = nil
      sentryOptions.tracesSampler = nil
      sentryOptions.beforeSend = { event in
        let exceptions = event.exceptions ?? []
        if exceptions.contains(where: { $0.type?.contains("Unhandled JS Exception") == true }) { return nil }
        if exceptions.contains(where: { $0.value?.contains("ExceptionsManager.reportException") == true }) {
          return nil
        }
        var tags = event.tags ?? [:]
        tags["event.origin"] = "ios"
        tags["event.environment"] = "native"
        event.tags = tags
        return event
      }
    }
    return true
  }

  func close() throws {
    SentrySDK.close()
  }

  func isEnabled() throws -> Bool {
    SentrySDK.isEnabled
  }

  func isSessionTrackingEnabled() throws -> Bool {
    SentrySDK.isEnabled && sessionTracking
  }

  func fetchContext() throws -> any Promise<String> {
    return .async {
      guard SentrySDK.isEnabled else { return "" }
      var scope: [String: Any] = [:]
      SentrySDK.configureScope { scope = $0.serialize() }
      return Self.json(Self.merge(scope: scope))
    }
  }

  private static func merge(scope: [String: Any]) -> [String: Any] {
    var result = scope
    var contexts = (result["context"] as? [String: Any]) ?? [:]
    result.removeValue(forKey: "context")

    let info = Bundle.main.infoDictionary ?? [:]
    let bundleId = info["CFBundleIdentifier"] as? String ?? ""
    let version = info["CFBundleShortVersionString"] as? String ?? ""
    let build = info["CFBundleVersion"] as? String ?? ""
    result["release"] = ["id": bundleId, "version": version, "build": build]

    var device = (contexts["device"] as? [String: Any]) ?? [:]
    device["family"] = "iOS"
    device["model_id"] = modelIdentifier()
    device["simulator"] = isSimulator
    contexts["device"] = device

    var os = (contexts["os"] as? [String: Any]) ?? [:]
    os["name"] = "iOS"
    os["version"] = ProcessInfo.processInfo.operatingSystemVersionString
    contexts["os"] = os

    var app = (contexts["app"] as? [String: Any]) ?? [:]
    app["app_identifier"] = bundleId
    app["app_version"] = version
    app["app_build"] = build
    contexts["app"] = app

    result["contexts"] = contexts

    result.removeValue(forKey: "breadcrumbs")
    return result
  }

  private static var isSimulator: Bool {
    #if targetEnvironment(simulator)
      true
    #else
      false
    #endif
  }

  private static func modelIdentifier() -> String {
    if let simulated = ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"] {
      return simulated
    }
    var systemInfo = utsname()
    uname(&systemInfo)
    return withUnsafePointer(to: &systemInfo.machine) {
      $0.withMemoryRebound(to: CChar.self, capacity: 1) { String(cString: $0) }
    }
  }

  private static func json(_ object: [String: Any]) -> String {
    guard JSONSerialization.isValidJSONObject(object),
      let data = try? JSONSerialization.data(withJSONObject: object),
      let text = String(data: data, encoding: .utf8)
    else { return "" }
    return text
  }
}
