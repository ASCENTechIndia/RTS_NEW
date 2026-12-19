
const repo = require("./FrmMandapStallPermission.repo");
const { AppError } = require("../../../libs/errors");

async function submitMandapStallPermissionService(payload) {
  let outBinds;

  try {
    outBinds = await repo.insertMandapStallPermission(payload);
  } catch (error) {
    console.error("Mandap Stall Service Error:", error);

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Failed to execute Mandap / Stall procedure.",
      500
    );
  }

  if (!outBinds) {
    throw new AppError(
      "No response received from Oracle procedure.",
      500
    );
  }

  const errCode = outBinds.out_errcode;
  const errMsg = outBinds.out_errmsg;
  const appliNo = outBinds.out_applino;
  const applId = outBinds.out_applid;

  console.log("MANDAP STALL OUT BINDS:", {
    errCode,
    errMsg,
    appliNo,
    applId,
  });

  if (Number(errCode) !== 9999) {
    throw new AppError(
      errMsg || "Failed to submit Mandap / Stall Permission application.",
      400
    );
  }

  return {
    success: true,
    errCode,
    message: errMsg || "Application submitted successfully.",
    applicationNumber: appliNo,
    applicationId: applId,
  };
}

module.exports = {
  submitMandapStallPermissionService,
};
