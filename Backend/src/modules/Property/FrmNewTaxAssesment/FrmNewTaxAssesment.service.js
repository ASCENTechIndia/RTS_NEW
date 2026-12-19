const repo = require("./FrmNewTaxAssesment.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit New Property Tax Assessment application.
 */
async function submitNewPropertyTaxAssessmentService(payload) {
  const outBinds = await repo.insertNewPropertyTaxAssessment(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit New Property Tax Assessment application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.out_errcode,
    message:
      outBinds.out_ErrMsg ||
      "Property Assessment Application Inserted Successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitNewPropertyTaxAssessmentService,
};
