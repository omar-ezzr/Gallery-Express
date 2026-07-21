const AppError = require("../errors/AppError");

function validate(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }

      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }

      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }

      return next();
    } catch (error) {
      const message = error.issues?.[0]?.message || "Invalid request";
      return next(new AppError(message, 400, "INVALID_REQUEST", error.issues));
    }
  };
}

module.exports = validate;
