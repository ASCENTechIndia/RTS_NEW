const repo = require("./FrmRoadCuttingPermission.repo");
const { AppError } = require("../../../libs/errors");

async function submitRoadCuttingPermissionService(payload) {
  let outBinds;

  try {
    outBinds = await repo.insertRoadCuttingPermission(payload);
  } catch (error) {
    console.error("Road Cutting Permission Service Error:", error);

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Failed to execute Road Cutting procedure",
      500
    );
  }

  if (!outBinds) {
    throw new AppError("No response received from Oracle procedure", 500);
  }

  const errCode = Number(outBinds.out_errcode);

  if (errCode !== 9999) {
    throw new AppError(
      outBinds.out_errmsg ||
        "Failed to submit Road Cutting Permission application",
      400
    );
  }

  return {
    success: true,
    errCode,
    message:
      outBinds.out_errmsg || "Application submitted successfully.",
    applicationNumber: outBinds.out_applino,
    applicationId: outBinds.out_applid,
  };
}

module.exports = {
  submitRoadCuttingPermissionService,
};