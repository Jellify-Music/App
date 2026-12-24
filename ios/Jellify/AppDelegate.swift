import CarPlay
import NitroUIApp
import NitroUIDev
import NitroUIRuntime
import Ota
import UIKit

@main
final class AppDelegate: NitroUIAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    LegacyStorage.migrate()
    Self.otaBundleProvider = StoredOtaBundle()
    nitroUIRegisterAppModules()
    registerDevLoader()
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  override func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    if connectingSceneSession.role == .carTemplateApplication {
      return UISceneConfiguration(name: "CarPlay", sessionRole: connectingSceneSession.role)
    }
    return super.application(application, configurationForConnecting: connectingSceneSession, options: options)
  }
}

/// Starts the downloaded OTA update, when one is stored, instead of the embedded bundle.
private final class StoredOtaBundle: OTABundleProvider {
  func resolveBundle(embeddedFileURL: URL) -> OTABundleDescriptor? {
    return descriptor(OtaBundle.storedBundleURL())
  }

  func handleLaunchFailure(bundle: OTABundleDescriptor, error: any Error) -> OTABundleDescriptor? {
    return descriptor(OtaBundle.rollBackFailedLaunch())
  }

  private func descriptor(_ url: URL?) -> OTABundleDescriptor? {
    guard let url else { return nil }
    return OTABundleDescriptor(fileURL: url, sourceURL: url, isOTA: true)
  }
}
