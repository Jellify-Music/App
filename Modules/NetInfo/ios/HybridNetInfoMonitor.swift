internal import Network
internal import NitroModules

final class HybridNetInfoMonitor: HybridNetInfoMonitorSpec {
  private let queue = DispatchQueue(label: "app.netinfo.monitor")
  private var monitor: NWPathMonitor?

  func configure(
    reachabilityLongTimeout: Double,
    reachabilityShortTimeout: Double,
    reachabilityRequestTimeout: Double
  ) throws {}

  func start(listener: any Callback<NetInfoNativeState, Void>) throws {
    monitor?.cancel()
    let monitor = NWPathMonitor()
    monitor.pathUpdateHandler = { path in
      listener.callAndForget(NetInfoNativeState(path: path))
    }
    self.monitor = monitor
    monitor.start(queue: queue)
  }

  func stop() throws {
    monitor?.cancel()
    monitor = nil
  }
}
