const express = require("express");
const router = express.Router();

const controller = require("./PropertyTaxExemption.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  propertyTaxExemptionSchema,
} = require("./PropertyTaxExemption.validation");

router.post(
  "/submit",
  auth(),
  validate(propertyTaxExemptionSchema),
  controller.submitPropertyTaxExemption
);

module.exports = router;
