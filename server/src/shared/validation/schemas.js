const { z } = require("zod");

const objectId = z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), {
  message: "Invalid id",
});

const username = z.string().trim().min(1, "username is required").max(80).transform((value) => value.toLowerCase());

const password = z.string().min(6, "password must be at least 6 characters").max(256);
const role = z.enum(["user", "creator", "admin"]);
const accountStatus = z.enum(["active", "suspended", "disabled"]);
const reactionType = z.enum(["like"]);
const currency = z.enum(["MAD"]);
const moneyMinor = z.coerce.number().int().min(0);
const orderStatus = z.enum(["pending", "payment_processing", "paid", "licence_granted", "failed", "cancelled", "refunded"]);
const licenceType = z.enum(["personal", "commercial"]);

module.exports = {
  z,
  objectId,
  username,
  password,
  role,
  accountStatus,
  reactionType,
  currency,
  moneyMinor,
  orderStatus,
  licenceType,
};
