const repo = require("./FrmNewTaxAssesment.repo");

/**
 * Submit New Property Tax Assessment application.
 */
async function submitNewPropertyTaxAssessmentService(payload) {
  const result = await repo.insertNewPropertyTaxAssessment(payload);

  return {
    success: true,
    message: "New Property Tax Assessment application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitNewPropertyTaxAssessmentService,
};
