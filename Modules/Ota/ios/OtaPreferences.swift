import Foundation

final class OtaPreferences {
  static let suiteName = "NitroOtaPrefs"

  private let defaults = UserDefaults(suiteName: OtaPreferences.suiteName) ?? .standard

  private static let appVersion: String = {
    let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unknown"
    return version.replacingOccurrences(of: ".", with: "_")
  }()

  private func key(_ name: String) -> String { "\(name)_\(OtaPreferences.appVersion)" }

  private static var documentsPath: String {
    FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].path
  }

  private func relativePath(_ path: String) -> String {
    if path.isEmpty { return path }
    let documents = OtaPreferences.documentsPath
    if path.hasPrefix(documents) {
      let relative = String(path.dropFirst(documents.count))
      return relative.hasPrefix("/") ? String(relative.dropFirst()) : relative
    }
    if let range = path.range(of: "/Documents/") { return String(path[range.upperBound...]) }
    return path
  }

  private func absolutePath(_ stored: String) -> String {
    if stored.isEmpty { return stored }
    let documents = OtaPreferences.documentsPath
    if !stored.hasPrefix("/") { return documents + "/" + stored }
    if FileManager.default.fileExists(atPath: stored) { return stored }
    if let range = stored.range(of: "/Documents/") {
      return documents + "/" + String(stored[range.upperBound...])
    }
    return stored
  }

  private func set(_ value: Any?, for name: String) {
    defaults.set(value, forKey: key(name))
    defaults.synchronize()
  }

  private func path(for name: String) -> String? {
    guard let stored = defaults.string(forKey: key(name)), !stored.isEmpty else { return nil }
    return absolutePath(stored)
  }

  var unzippedPath: String? {
    get { path(for: "ota_unzipped_path") }
    set { set(relativePath(newValue ?? ""), for: "ota_unzipped_path") }
  }

  var version: String? {
    get { defaults.string(forKey: key("ota_version")) }
    set { set(newValue, for: "ota_version") }
  }

  var bundleName: String? {
    get { defaults.string(forKey: key("ota_bundle_name")) }
    set { set(newValue, for: "ota_bundle_name") }
  }

  var previousUnzippedPath: String? {
    get { path(for: "ota_previous_unzipped_path") }
    set { set(relativePath(newValue ?? ""), for: "ota_previous_unzipped_path") }
  }

  var previousVersion: String? {
    get { defaults.string(forKey: key("ota_previous_version")) }
    set { set(newValue, for: "ota_previous_version") }
  }

  var rollbackCount: Int {
    get { defaults.integer(forKey: key("ota_rollback_count")) }
    set { set(newValue, for: "ota_rollback_count") }
  }

  var pendingValidation: Bool {
    get { defaults.bool(forKey: key("ota_pending_validation")) }
    set { set(newValue, for: "ota_pending_validation") }
  }

  var notifiedRollbackCount: Int {
    get { defaults.integer(forKey: key("ota_notified_rollback_count")) }
    set { set(newValue, for: "ota_notified_rollback_count") }
  }

  var blacklistedVersionsJson: String {
    defaults.string(forKey: key("ota_blacklisted_versions")) ?? "[]"
  }

  var rollbackHistoryJson: String {
    defaults.string(forKey: key("ota_rollback_history")) ?? "[]"
  }

  var blacklistedVersions: [String] {
    get { Self.decode(blacklistedVersionsJson) as? [String] ?? [] }
    set { set(Self.encode(newValue), for: "ota_blacklisted_versions") }
  }

  var rollbackHistory: [[String: Any]] {
    get { Self.decode(rollbackHistoryJson) as? [[String: Any]] ?? [] }
    set { set(Self.encode(newValue), for: "ota_rollback_history") }
  }

  private static func decode(_ json: String) -> Any? {
    guard let data = json.data(using: .utf8) else { return nil }
    return try? JSONSerialization.jsonObject(with: data)
  }

  private static func encode(_ value: Any) -> String? {
    guard let data = try? JSONSerialization.data(withJSONObject: value) else { return nil }
    return String(data: data, encoding: .utf8)
  }

  static func appVersionName() -> String {
    Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unknown"
  }

  func rollBack(reason: String) {
    let currentVersion = version
    let previousPath = previousUnzippedPath
    let previousVersion = previousVersion

    if let current = currentVersion, !current.isEmpty, !blacklistedVersions.contains(current) {
      blacklistedVersions = blacklistedVersions + [current]
    }

    let count = rollbackCount + 1
    rollbackCount = count

    let toOriginal = (previousPath ?? "").isEmpty || count > 3
    rollbackHistory =
      rollbackHistory + [
        [
          "timestamp": Int(Date().timeIntervalSince1970 * 1000),
          "fromVersion": currentVersion ?? "unknown",
          "toVersion": toOriginal ? "original" : (previousVersion ?? "unknown"),
          "reason": count > 3 ? "max_rollbacks_exceeded" : reason,
        ]
      ]

    if toOriginal {
      unzippedPath = ""
      version = ""
      rollbackCount = 0
    } else {
      unzippedPath = previousPath
      version = previousVersion ?? ""
      previousUnzippedPath = ""
      self.previousVersion = ""
    }
    pendingValidation = false
  }
}
