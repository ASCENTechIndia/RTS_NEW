const repo = require("./PropertyTaxExemption.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Property Tax Exemption application.
 */
async function submitPropertyTaxExemptionService(payload) {
  const outBinds = await repo.insertPropertyTaxExemption(payload);

  if (outBinds.OUT_ERRCODE !== 9999) {
    throw new AppError(
      outBinds.OUT_ERRMSG ||
        "Failed to submit Property Tax Exemption application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.OUT_ERRCODE,
    message: outBinds.OUT_ERRMSG || "Application submitted successfully.",
    applicationNumber: outBinds.OUT_APPLINO,
    applicationId: outBinds.OUT_APPLID,
  };
}

module.exports = {
  submitPropertyTaxExemptionService,
};
