const repo = require("./FrmMandapStallPermission.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Mandap / Stall Permission application.
 */
async function submitMandapStallPermissionService(payload) {
  const outBinds = await repo.insertMandapStallPermission(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Mandap / Stall Permission application",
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
  submitMandapStallPermissionService,
};
