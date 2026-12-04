internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

private final class VectorPathView: UIView {
  private let shape = CAShapeLayer()

  var commands: [Double] = [] { didSet { updatePath() } }
  var viewBoxWidth: CGFloat = 1 { didSet { updatePath() } }
  var viewBoxHeight: CGFloat = 1 { didSet { updatePath() } }

  override init(frame: CGRect) {
    super.init(frame: frame)
    shape.fillRule = .nonZero
    layer.addSublayer(shape)
  }

  required init?(coder: NSCoder) { fatalError() }

  var fill: UIColor? {
    didSet { withoutAnimation { shape.fillColor = fill?.cgColor } }
  }

  private func withoutAnimation(_ change: () -> Void) {
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    change()
    CATransaction.commit()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    updatePath()
  }

  private func updatePath() {
    guard viewBoxWidth > 0, viewBoxHeight > 0, bounds.width > 0, bounds.height > 0 else {
      withoutAnimation { shape.path = nil }
      return
    }
    let path = CGMutablePath()
    var i = 0
    while i < commands.count {
      switch commands[i] {
      case 0:
        path.move(to: CGPoint(x: commands[i + 1], y: commands[i + 2]))
        i += 3
      case 1:
        path.addLine(to: CGPoint(x: commands[i + 1], y: commands[i + 2]))
        i += 3
      case 2:
        path.addCurve(
          to: CGPoint(x: commands[i + 5], y: commands[i + 6]),
          control1: CGPoint(x: commands[i + 1], y: commands[i + 2]),
          control2: CGPoint(x: commands[i + 3], y: commands[i + 4]))
        i += 7
      default:
        path.closeSubpath()
        i += 1
      }
    }
    let scale = min(bounds.width / viewBoxWidth, bounds.height / viewBoxHeight)
    var transform = CGAffineTransform(
      translationX: (bounds.width - viewBoxWidth * scale) / 2,
      y: (bounds.height - viewBoxHeight * scale) / 2
    ).scaledBy(x: scale, y: scale)
    withoutAnimation {
      shape.frame = bounds
      shape.path = path.copy(using: &transform)
    }
  }
}

final class HybridVectorPath: HybridVectorPathSpec {
  typealias AllowedChildrenType = any View

  private let pathView = VectorPathView()
  var view: UIView { pathView }
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  var commands: [Double] = [] {
    didSet { pathView.commands = commands }
  }

  var viewBoxWidth: Double = 1 {
    didSet { pathView.viewBoxWidth = CGFloat(viewBoxWidth) }
  }

  var viewBoxHeight: Double = 1 {
    didSet { pathView.viewBoxHeight = CGFloat(viewBoxHeight) }
  }

  var fill: Double? {
    didSet { pathView.fill = fill.map { UIColor(rgba: UInt32($0)) } }
  }

  func appendChild(child: any HybridViewSpec) throws {}

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {}

  func removeChild(child: any HybridViewSpec) throws {}
}
