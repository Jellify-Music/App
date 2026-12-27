internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// iOS has no touch ripple, so this is a plain container whose ripple props are kept but not drawn.
final class HybridRipple: HybridRippleSpec {
  typealias AllowedChildrenType = any View

  let view = UIView()
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  override init() throws {
    try super.init()
  }

  var rippleColor: Double?

  var rippleCornerRadius: Double = 0
}
