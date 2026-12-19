const express = require("express");
const router = express.Router();

const controller = require("./FrmWaterDisconnection.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  frmWaterDisconnectionSchema,
} = require("./FrmWaterDisconnection.validation");

router.post(
  "/submit",
  // auth(),
  validate(frmWaterDisconnectionSchema),
  controller.submitWaterDisconnection
);

module.exports = router;
