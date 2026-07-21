const { z } = require("zod");

const objectId = z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), {
  message: "Invalid id",
});

const username = z.string().trim().min(1, "username is required").max(80).transform((value) => value.toLowerCase());

const password = z.string().min(6, "password must be at least 6 characters").max(256);

module.exports = {
  z,
  objectId,
  username,
  password,
};
