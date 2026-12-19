import Foundation
internal import NitroModules

final class HybridOta: HybridOtaSpec {
  private static let queue = DispatchQueue(label: "com.margelo.ota")
  private let manager = OtaManager()

  func getAppVersion() throws -> String { OtaPreferences.appVersionName() }

  func checkForUpdates(versionCheckUrl: String) throws -> any Promise<Bool> {
    return .parallel(Self.queue) { try self.manager.checkForUpdates(versionCheckUrl) }
  }

  func downloadZipFromUrl(
    downloadUrl: String, onProgress: (any Callback<(Double, Double), Void>)?,
    bundleFilePath: String?
  ) throws -> any Promise<String> {
    return .parallel(Self.queue) {
      try self.manager.downloadAndUnzip(
        downloadUrl,
        onProgress: onProgress.map { callback in
          { received, total in callback(Double(received), Double(total)) }
        },
        bundleFilePath: bundleFilePath)
    }
  }

  func getStoredOtaVersion() throws -> String? { manager.storedVersion }

  func getStoredUnzippedPath() throws -> String? { manager.storedPath }

  func supportsPatches() throws -> Bool { true }

  func rollbackToPreviousBundle() throws -> any Promise<Bool> {
    return .parallel(Self.queue) {
      self.manager.rollBack(reason: "manual")
      return true
    }
  }

  func confirmBundle() throws { manager.confirm() }

  func getBlacklistedVersions() throws -> any Promise<String> {
    return .parallel(Self.queue) { self.manager.blacklistedVersionsJson }
  }

  func getRollbackHistory() throws -> any Promise<String> {
    return .parallel(Self.queue) { self.manager.rollbackHistoryJson }
  }

  func markCurrentBundleAsBad(reason: String) throws -> any Promise<Void> {
    return .parallel(Self.queue) { self.manager.markCurrentBundleAsBad(reason: reason) }
  }

  func getNotifiedRollbackCount() throws -> Double { Double(manager.notifiedRollbackCount) }

  func acknowledgeRollbackHistory() throws {
    manager.notifiedRollbackCount = manager.rollbackHistoryLength
  }
}
