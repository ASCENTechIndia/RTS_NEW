const express = require("express");
const router = express.Router();

const controller = require("./WaterReconnection.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  waterReconnectionSchema,
} = require("./WaterReconnection.validation");

router.post(
  "/submit",
  auth(),
  validate(waterReconnectionSchema),
  controller.submitWaterReconnection
);

module.exports = router;
