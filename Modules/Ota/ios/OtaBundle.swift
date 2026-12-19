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
}
