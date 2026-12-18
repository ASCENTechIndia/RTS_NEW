
import { newAssessmentSchema } from "./schemas/newAssessment.schema.js";

// Other schemas will be added as we implement each form.
export const propertyValidationSchemas = {
  newAssessment: newAssessmentSchema,
};

export {
  newAssessmentSchema,
};
