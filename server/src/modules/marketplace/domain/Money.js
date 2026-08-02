class Money {
  constructor(amountMinor, currency) {
    if (!Number.isInteger(amountMinor) || amountMinor < 0) {
      throw new Error("amountMinor must be a non-negative integer");
    }

    if (!["MAD"].includes(currency)) {
      throw new Error("currency is not supported");
    }

    this.amountMinor = amountMinor;
    this.currency = currency;
  }

  static fromMajor(amount, currency = "MAD") {
    return new Money(Math.round(Number(amount) * 100), currency);
  }

  equals(other) {
    if (this.currency !== other.currency) {
      throw new Error("cannot compare money with different currencies");
    }

    return this.amountMinor === other.amountMinor;
  }

  isGreaterThan(other) {
    if (this.currency !== other.currency) {
      throw new Error("cannot compare money with different currencies");
    }

    return this.amountMinor > other.amountMinor;
  }
}

module.exports = Money;
