const repo = require("./UnoccupiedPropertyTaxExemption.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Unoccupied Property Tax Exemption application.
 */
async function submitUnoccupiedPropertyTaxExemptionService(payload) {
  const outBinds = await repo.insertUnoccupiedPropertyTaxExemption(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Unoccupied Property Tax Exemption application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.out_errcode,
    message: outBinds.out_ErrMsg || "Application submitted successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitUnoccupiedPropertyTaxExemptionService,
};
