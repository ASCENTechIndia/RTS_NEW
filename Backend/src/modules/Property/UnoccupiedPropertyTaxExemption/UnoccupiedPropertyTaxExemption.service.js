
const repo = require("./UnoccupiedPropertyTaxExemption.repo");
const { AppError } = require("../../../libs/errors");

async function submitUnoccupiedPropertyTaxExemptionService(payload) {
  const outBinds = await repo.insertUnoccupiedPropertyTaxExemption(payload);

  // Exact OUT bind names from Repository
  const errCode = Number(outBinds.OUT_ERRCODE);
  const errMsg = outBinds.OUT_ERRMSG;
  const applicationNumber = outBinds.OUT_APPLINO;
  const applicationId = outBinds.OUT_APPLID;

  // Confirm with the procedure owner that 9999 is its success code.
  if (errCode !== 9999) {
    throw new AppError(
      errMsg || `Application submission failed. Oracle error code: ${errCode}`,
      400
    );
  }

  return {
    success: true,
    errCode,
    message: errMsg || "Application submitted successfully.",
    applicationNumber,
    applicationId,
  };
}

module.exports = {
  submitUnoccupiedPropertyTaxExemptionService,
};
