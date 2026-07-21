const { z, username, password } = require("../../shared/validation/schemas");

const credentialsSchema = z.object({
  username,
  password,
}).strict();

module.exports = {
  credentialsSchema,
};
