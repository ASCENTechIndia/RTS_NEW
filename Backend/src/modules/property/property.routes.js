
import express from "express";
import { createNewAssessment } from "./property.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { propertyValidationSchemas } from "./property.validation.js";

const router = express.Router();

// New Property Tax Assessment
router.post(
  "/new-assessment",
  validate(propertyValidationSchemas.newAssessment),
  createNewAssessment
);

export default router;
