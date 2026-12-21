internal import NitroModules
internal import NitroModulesCxx
internal import NitroUIErrorReporting
internal import NitroUIRenderer
internal import UIKit

private final class ModalContentController: UIViewController {
  var onSizeChange: ((CGSize) -> Void)?
  private var lastSize = CGSize.zero

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    let size = view.bounds.size
    guard size != lastSize, size != .zero else { return }
    lastSize = size
    onSizeChange?(size)
  }
}

final class HybridModal: HybridModalSpec {
  typealias AllowedChildrenType = any View

  private enum PresentationState {
    case hidden, presenting, shown, dismissing
  }

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view = UIView()

  private let controller = ModalContentController()
  private var state = PresentationState.hidden
  private var owesDismiss = false

  override init() throws {
    try super.init()
    view.isHidden = true
    view.isUserInteractionEnabled = false
    controller.onSizeChange = { [weak self] size in self?.emitWindowSize(size) }
  }

  deinit {
    guard state == .shown || state == .presenting else { return }
    Self.dismissWhenSettled(controller)
  }

  private static func dismissWhenSettled(_ controller: UIViewController) {
    DispatchQueue.main.async {
      if controller.isBeingPresented || controller.isBeingDismissed {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { dismissWhenSettled(controller) }
        return
      }
      controller.dismiss(animated: false)
    }
  }

  var visible = false

  var transparent = false
  var animationType = ModalAnimationType.none
  var onRequestClose: (any Callback<(), Void>)?
  var onDismiss: (any Callback<(), Void>)?

  var onWindowSizeChange: (any Callback<(ModalWindowSize), Void>)? {
    didSet {
      if onWindowSizeChange != nil { emitWindowSize(Self.windowSize()) }
    }
  }

  func afterUpdate() throws {
    controller.modalPresentationStyle = transparent ? .overFullScreen : .fullScreen
    controller.modalTransitionStyle = animationType == .fade ? .crossDissolve : .coverVertical
    controller.view.backgroundColor = transparent ? .clear : .white
    sync()
  }

  func setFrame(frame: Frame) throws {}

  func appendChild(child: any HybridViewSpec) throws {
    controller.view.addSubview(child.view)
    child.parentReference = self
  }

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {
    if child === beforeChild { return }
    controller.view.insertSubview(child.view, belowSubview: beforeChild.view)
    child.parentReference = self
  }

  func removeChild(child: any HybridViewSpec) throws {
    child.view.removeFromSuperview()
    child.parentReference = nil
  }

  private func sync() {
    if visible { owesDismiss = true }
    switch (visible, state) {
    case (true, .hidden): present()
    case (false, .shown): dismiss()
    case (false, .hidden) where owesDismiss:
      owesDismiss = false
      DispatchQueue.main.async { [weak self] in self?.emitDismiss() }
    default: break
    }
  }

  private func present() {
    guard let host = Self.topViewController() else { return }
    if host.isBeingDismissed || host.isBeingPresented {
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { [weak self] in self?.sync() }
      return
    }
    state = .presenting
    emitWindowSize(Self.windowSize())
    host.present(controller, animated: animationType == .fade) { [weak self] in
      self?.state = .shown
      self?.sync()
    }
  }

  private func dismiss() {
    state = .dismissing
    controller.dismiss(animated: animationType == .fade) { [weak self] in
      self?.state = .hidden
      self?.sync()
    }
  }

  private func emitDismiss() {
    do {
      try onDismiss?.callSync()
    } catch {
      UncaughtErrorReporter.report(.uiCallback, error)
    }
  }

  private func emitWindowSize(_ size: CGSize) {
    emitWindowSize(ModalWindowSize(width: Double(size.width), height: Double(size.height)))
  }

  private func emitWindowSize(_ size: ModalWindowSize) {
    do {
      try onWindowSizeChange?.callSync(size)
    } catch {
      UncaughtErrorReporter.report(.uiCallback, error)
    }
  }

  private static func keyWindow() -> UIWindow? {
    UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first(where: { $0.isKeyWindow })
  }

  private static func windowSize() -> ModalWindowSize {
    let size = keyWindow()?.bounds.size ?? .zero
    return ModalWindowSize(width: Double(size.width), height: Double(size.height))
  }

  private static func topViewController() -> UIViewController? {
    var top = keyWindow()?.rootViewController
    while let presented = top?.presentedViewController {
      top = presented
    }
    return top
  }
}
