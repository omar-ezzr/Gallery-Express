class InvalidMoneyError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvalidMoneyError";
  }
}

module.exports = InvalidMoneyError;
