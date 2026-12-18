const express = require("express");
const router = express.Router();

const controller = require("./PropertyTaxReassessment.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  propertyTaxReassessmentSchema,
} = require("./PropertyTaxReassessment.validation");

router.post(
  "/submit",
  auth(),
  validate(propertyTaxReassessmentSchema),
  controller.submitPropertyTaxReassessment
);

module.exports = router;
