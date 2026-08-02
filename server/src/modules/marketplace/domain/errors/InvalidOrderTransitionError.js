class InvalidOrderTransitionError extends Error {
  constructor(fromStatus, toStatus) {
    super(`Invalid order transition from ${fromStatus} to ${toStatus}`);
    this.name = "InvalidOrderTransitionError";
    this.fromStatus = fromStatus;
    this.toStatus = toStatus;
  }
}

module.exports = InvalidOrderTransitionError;
