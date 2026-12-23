public import Foundation

public enum OtaBundle {
  /// The downloaded bundle to run instead of the embedded one, or nil. Also arms the crash guard.
  public static func storedBundleURL() -> URL? {
    OtaCrashGuard.install()
    guard let path = OtaPreferences().unzippedPath,
      FileManager.default.fileExists(atPath: path)
    else { return nil }
    return URL(fileURLWithPath: path)
  }

  /// Rolls back an update that could not start, so its version isn't reported as the running one.
  /// Returns the previous update to try instead, or nil for the embedded bundle.
  public static func rollBackFailedLaunch() -> URL? {
    OtaPreferences().rollBack(reason: "launch_failed")
    return storedBundleURL()
  }
}
