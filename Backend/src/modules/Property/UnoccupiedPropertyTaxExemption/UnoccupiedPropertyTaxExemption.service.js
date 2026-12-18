const repo = require("./UnoccupiedPropertyTaxExemption.repo");

/**
 * Submit Unoccupied Property Tax Exemption application.
 */
async function submitUnoccupiedPropertyTaxExemptionService(payload) {
  const result = await repo.insertUnoccupiedPropertyTaxExemption(payload);

  return {
    success: true,
    message:
      "Unoccupied Property Tax Exemption application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitUnoccupiedPropertyTaxExemptionService,
};
