const repo = require("./PropertyTaxReassessment.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Property Tax Reassessment application.
 */
async function submitPropertyTaxReassessmentService(payload) {
  const outBinds = await repo.insertPropertyTaxReassessment(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Property Tax Reassessment application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.out_errcode,
    message:
      outBinds.out_ErrMsg ||
      "Property Tax Reassessment Application Inserted Successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitPropertyTaxReassessmentService,
};
