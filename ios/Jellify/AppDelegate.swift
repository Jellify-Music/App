import CarPlay
import NitroUIApp
import NitroUIDev
import NitroUIRuntime
import Ota
import UIKit

@main
final class AppDelegate: NitroUIAppDelegate {
  override var bundledJavaScriptURL: URL {
    OtaBundle.storedBundleURL() ?? super.bundledJavaScriptURL
  }

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    LegacyStorage.migrate()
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
