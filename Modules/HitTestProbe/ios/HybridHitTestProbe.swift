internal import NitroModules
internal import UIKit

final class HybridHitTestProbe: HybridHitTestProbeSpec {
  static func hitTestID(x: Double, y: Double) throws -> String? {
    #if DEBUG
      let window = UIApplication.shared.connectedScenes
        .compactMap { ($0 as? UIWindowScene)?.keyWindow }
        .first
      var view = window?.hitTest(CGPoint(x: x, y: y), with: nil)
      while let current = view {
        if let id = current.accessibilityIdentifier, !id.isEmpty { return id }
        view = current.superview
      }
    #endif
    return nil
  }
}
