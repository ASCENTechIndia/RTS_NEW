const repo = require("./FrmMovieShootingPermission.repo");
const { AppError } = require("../../../libs/errors");

async function submitMovieShootingPermissionService(payload) {
  let outBinds;

  try {
    outBinds = await repo.insertMovieShootingPermission(payload);
  } catch (error) {
    console.error("Movie Shooting Permission Service Error:", error);

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Failed to execute Movie Shooting Permission procedure",
      500
    );
  }

  if (!outBinds) {
    throw new AppError("No response received from Oracle procedure", 500);
  }

  const errCode = Number(outBinds.out_errcode);

  if (errCode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Movie Shooting Permission application",
      400
    );
  }

  return {
    success: true,
    errCode,
    message:
      outBinds.out_ErrMsg || "Shooting Permission Application submitted successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitMovieShootingPermissionService,
};
