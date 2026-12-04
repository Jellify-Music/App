internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridSpinner: HybridSpinnerSpec {
  typealias AllowedChildrenType = any View

  let view = UIActivityIndicatorView(style: .medium)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  override init() throws {
    try super.init()
    view.hidesWhenStopped = false
    view.startAnimating()
  }

  var size: SpinnerSize = .small {
    didSet {
      view.style = size == .large ? .large : .medium
      view.startAnimating()
    }
  }

  var color: Double? {
    didSet { view.color = color.map { UIColor(rgba: UInt32($0)) } }
  }

  func appendChild(child: any HybridViewSpec) throws {}

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {}

  func removeChild(child: any HybridViewSpec) throws {}
}
