internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridReducedMotion: HybridReducedMotionSpec {
  private static var listener: (any Callback<Bool, Void>)?
  private static var observer: (any NSObjectProtocol)?

  static func isEnabled() throws -> Bool {
    UIAccessibility.isReduceMotionEnabled
  }

  static func setOnChange(listener: any Callback<Bool, Void>) throws {
    Self.listener = listener
    guard observer == nil else { return }
    observer = NotificationCenter.default.addObserver(
      forName: UIAccessibility.reduceMotionStatusDidChangeNotification,
      object: nil,
      queue: .main
    ) { _ in
      Self.listener?.callAndForget(UIAccessibility.isReduceMotionEnabled)
    }
  }
}
