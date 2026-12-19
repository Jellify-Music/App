import UIKit
internal import NitroModules

final class HybridViewInsets: HybridViewInsetsSpec {
  func getTextInsets(testID: String) throws -> [Double] {
    if Thread.isMainThread {
      return MainActor.assumeIsolated { Self.textInsets(testID) }
    }
    return DispatchQueue.main.sync { MainActor.assumeIsolated { Self.textInsets(testID) } }
  }

  @MainActor
  private static func textInsets(_ testID: String) -> [Double] {
    let windows = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap(\.windows)
    guard let field = windows.lazy.compactMap({ find(testID, in: $0) }).first else { return [] }
    let bounds = field.bounds
    let text = field.textRect(forBounds: bounds)
    let scale = field.traitCollection.displayScale
    return [text.minX, text.minY, bounds.maxX - text.maxX, bounds.maxY - text.maxY].map {
      Double($0 * scale)
    }
  }

  @MainActor
  private static func find(_ testID: String, in view: UIView) -> UITextField? {
    if let field = view as? UITextField, field.accessibilityIdentifier == testID { return field }
    for child in view.subviews {
      if let field = find(testID, in: child) { return field }
    }
    return nil
  }
}
