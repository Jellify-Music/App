internal import NitroModules

/// Downloads can only be moved on Android, which alone has SD cards. Nothing calls this on iOS.
final class HybridDownloadStorage: HybridDownloadStorageSpec {
  func getFreeSpace(directory: String?) throws -> Double {
    return 0
  }

  func copyDownload(trackId: String, directory: String?) throws -> any Promise<Void> {
    return .resolved()
  }

  func removeLeftoverCopies(sdCardDirectory: String, keepTrackId: String?) throws -> any Promise<Void> {
    return .resolved()
  }
}
