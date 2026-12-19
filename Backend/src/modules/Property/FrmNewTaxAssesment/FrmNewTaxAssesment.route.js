const express = require("express");
const router = express.Router();

const controller = require("./FrmNewTaxAssesment.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  newPropertyTaxAssessmentSchema,
} = require("./FrmNewTaxAssesment.validation");

router.post(
  "/submit",
  // auth(),
  validate(newPropertyTaxAssessmentSchema),
  controller.submitNewPropertyTaxAssessment
);

module.exports = router;
