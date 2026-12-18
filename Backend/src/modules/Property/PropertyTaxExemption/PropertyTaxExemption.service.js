const repo = require("./PropertyTaxExemption.repo");

/**
 * Submit Property Tax Exemption application.
 */
async function submitPropertyTaxExemptionService(payload) {
  const result = await repo.insertPropertyTaxExemption(payload);

  return {
    success: true,
    message: "Property Tax Exemption application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitPropertyTaxExemptionService,
};
