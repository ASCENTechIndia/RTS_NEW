
const repo = require("./PropertyTaxReassessment.repo");

/**
 * Submit Property Tax Reassessment application.
 */
async function submitPropertyTaxReassessmentService(payload) {
  const outBinds = await repo.insertPropertyTaxReassessment(payload);

  // Use exact bind names declared in the Repository.
  const errCode = Number(outBinds.OUT_ERRCODE);
  const errMsg = outBinds.OUT_ERRMSG;
  const applicationNumber = outBinds.OUT_APPLINO;
  const applicationId = outBinds.OUT_APPLID;

  if (errCode !== 9999) {
    throw new Error(
      errMsg ||
        `Failed to submit Property Tax Reassessment. Error code: ${errCode}`
    );
  }

  return {
    success: true,
    errCode,
    message:
      errMsg ||
      "Property Tax Reassessment Application Inserted Successfully.",
    applicationNumber,
    applicationId,
  };
}

module.exports = {
  submitPropertyTaxReassessmentService,
};
