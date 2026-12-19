const express = require("express");
const router = express.Router();

const controller = require("./NewWaterConnection.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  newWaterConnectionSchema,
} = require("./NewWaterConnection.validation");

router.post(
  "/submit",
  auth(),
  validate(newWaterConnectionSchema),
  controller.submitNewWaterConnection
);

module.exports = router;
