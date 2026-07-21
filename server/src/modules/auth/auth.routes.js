const express = require("express");
const validate = require("../../shared/validation/validate");
const asyncHandler = require("../../shared/middleware/asyncHandler");
const authController = require("./auth.controller");
const { credentialsSchema } = require("./auth.validation");

const router = express.Router({ caseSensitive: true });

router.post("/register", validate({ body: credentialsSchema }), asyncHandler(authController.register));
router.post("/login", validate({ body: credentialsSchema }), asyncHandler(authController.login));

module.exports = router;
