const repo = require("./FrmTreeBranchCutting.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Tree Felling / Branch Cutting Permission application.
 */
async function submitTreeBranchCuttingService(payload) {
  const outBinds = await repo.insertTreeBranchCutting(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Tree Felling / Branch Cutting application",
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
  submitTreeBranchCuttingService,
};
