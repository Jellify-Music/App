internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridMemoryWarning: HybridMemoryWarningSpec {
  private static var listener: (any Callback<(), Void>)?
  private static var observer: (any NSObjectProtocol)?

  static func setOnMemoryWarning(listener: any Callback<(), Void>) throws {
    Self.listener = listener
    guard observer == nil else { return }
    observer = NotificationCenter.default.addObserver(
      forName: UIApplication.didReceiveMemoryWarningNotification,
      object: nil,
      queue: .main
    ) { _ in
      Self.listener?.callAndForget()
    }
  }
}
