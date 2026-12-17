internal import Network
internal import NitroModules

final class HybridNetInfoMonitor: HybridNetInfoMonitorSpec {
  private let queue = DispatchQueue(label: "app.netinfo.monitor")
  private var monitor: NWPathMonitor?

  func start(listener: any Callback<NetInfoNativeState, Void>) throws {
    monitor?.cancel()
    let monitor = NWPathMonitor()
    var last: NetInfoStateType?
    monitor.pathUpdateHandler = { path in
      let state = NetInfoNativeState(path: path)
      guard state.type != last else { return }
      last = state.type
      listener.callAndForget(state)
    }
    self.monitor = monitor
    monitor.start(queue: queue)
  }

  func stop() throws {
    monitor?.cancel()
    monitor = nil
  }
}
