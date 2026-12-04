internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridSpinner: HybridSpinnerSpec {
  typealias AllowedChildrenType = any View

  private static let defaultColor = UIColor(red: 0.6, green: 0.6, blue: 0.6, alpha: 1)

  let view = UIActivityIndicatorView(style: .medium)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  override init() throws {
    try super.init()
    view.hidesWhenStopped = false
    view.color = Self.defaultColor
    view.startAnimating()
  }

  var size: SpinnerSize = .small {
    didSet {
      view.style = size == .large ? .large : .medium
      view.startAnimating()
    }
  }

  var color: Double? {
    didSet { view.color = color.map { UIColor(rgba: UInt32($0)) } ?? Self.defaultColor }
  }

  func appendChild(child: any HybridViewSpec) throws {}

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {}

  func removeChild(child: any HybridViewSpec) throws {}
}
