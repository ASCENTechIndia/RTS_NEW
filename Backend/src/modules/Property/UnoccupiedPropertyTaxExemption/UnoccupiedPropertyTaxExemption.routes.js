const express = require("express");
const router = express.Router();

const controller = require("./UnoccupiedPropertyTaxExemption.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  unoccupiedPropertyTaxExemptionSchema,
} = require("./UnoccupiedPropertyTaxExemption.validation");

router.post(
  "/submit",
  auth(),
  validate(unoccupiedPropertyTaxExemptionSchema),
  controller.submitUnoccupiedPropertyTaxExemption
);

module.exports = router;
