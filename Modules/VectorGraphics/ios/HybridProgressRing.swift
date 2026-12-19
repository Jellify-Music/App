internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

private final class ProgressRingView: UIView {
  private let arc = CAShapeLayer()

  var strokeWidth: CGFloat = 4 {
    didSet { updatePath() }
  }

  var color: UIColor? {
    didSet { arc.strokeColor = color?.cgColor }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    arc.fillColor = nil
    arc.lineCap = .round
    arc.strokeStart = 0
    arc.strokeEnd = 0
    layer.addSublayer(arc)
  }

  required init?(coder: NSCoder) { fatalError() }

  override func layoutSubviews() {
    super.layoutSubviews()
    updatePath()
  }

  func setProgress(_ progress: CGFloat, animated: Bool) {
    let target = min(max(progress, 0), 1)
    let from = arc.presentation()?.strokeEnd ?? arc.strokeEnd
    arc.removeAnimation(forKey: "progress")
    arc.strokeEnd = target
    guard animated, window != nil else { return }
    let animation = CABasicAnimation(keyPath: "strokeEnd")
    animation.fromValue = from
    animation.toValue = target
    animation.duration = 0.3
    animation.timingFunction = CAMediaTimingFunction(controlPoints: 0.5, 1, 0.89, 1)
    arc.add(animation, forKey: "progress")
  }

  private func updatePath() {
    let radius = (min(bounds.width, bounds.height) - strokeWidth) / 2
    guard radius > 0 else {
      arc.path = nil
      return
    }
    arc.frame = bounds
    arc.lineWidth = strokeWidth
    arc.path = UIBezierPath(
      arcCenter: CGPoint(x: bounds.midX, y: bounds.midY),
      radius: radius,
      startAngle: -.pi / 2,
      endAngle: 1.5 * .pi,
      clockwise: true
    ).cgPath
  }
}

final class HybridProgressRing: HybridProgressRingSpec {
  typealias AllowedChildrenType = any View

  private let ringView = ProgressRingView()
  var view: UIView { ringView }
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  private var didSetProgress = false

  var progress: Double = 0 {
    didSet {
      ringView.setProgress(CGFloat(progress), animated: didSetProgress)
      didSetProgress = true
    }
  }

  var strokeWidth: Double = 4 {
    didSet { ringView.strokeWidth = CGFloat(strokeWidth) }
  }

  var color: Double? {
    didSet { ringView.color = color.map { UIColor(rgba: UInt32($0)) } }
  }

  func appendChild(child: any HybridViewSpec) throws {}

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {}

  func removeChild(child: any HybridViewSpec) throws {}
}
