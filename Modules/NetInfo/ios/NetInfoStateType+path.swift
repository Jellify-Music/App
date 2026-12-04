internal import Network

extension NetInfoStateType {
  init(path: NWPath) {
    guard path.status == .satisfied else {
      self = .none
      return
    }
    if path.usesInterfaceType(.wifi) {
      self = .wifi
    } else if path.usesInterfaceType(.cellular) {
      self = .cellular
    } else if path.usesInterfaceType(.wiredEthernet) {
      self = .ethernet
    } else {
      self = .other
    }
  }
}
