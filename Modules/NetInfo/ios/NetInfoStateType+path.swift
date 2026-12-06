internal import Network

extension NetInfoStateType {
  init(path: NWPath) {
    if path.status != .satisfied {
      self = .none
    } else if path.usesInterfaceType(.cellular) && !path.usesInterfaceType(.wifi) {
      self = .cellular
    } else {
      self = .wifi
    }
  }
}
