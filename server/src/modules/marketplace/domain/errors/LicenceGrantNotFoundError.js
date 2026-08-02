class LicenceGrantNotFoundError extends Error {
  constructor(message = "Licence grant not found") {
    super(message);
    this.name = "LicenceGrantNotFoundError";
  }
}

module.exports = LicenceGrantNotFoundError;
