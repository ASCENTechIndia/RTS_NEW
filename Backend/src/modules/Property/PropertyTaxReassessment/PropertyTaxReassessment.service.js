const repo = require("./PropertyTaxReassessment.repo");

/**
 * Submit Property Tax Reassessment application.
 */
async function submitPropertyTaxReassessmentService(payload) {
  const result = await repo.insertPropertyTaxReassessment(payload);

  return {
    success: true,
    message: "Property Tax Reassessment application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitPropertyTaxReassessmentService,
};
