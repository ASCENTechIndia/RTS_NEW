
const repo = require("./NewWaterConnection.repo");
const { AppError } = require("../../../libs/errors");

async function submitNewWaterConnectionService(payload) {
  try {
    const outBinds = await repo.insertNewWaterConnection(payload);

    console.log("NEW WATER CONNECTION OUT BINDS:", outBinds);

    const errCode = Number(outBinds.OUT_ERRCODE);
    const errMsg = outBinds.OUT_ERRMSG;

    if (errCode !== 9999) {
      throw new AppError(
        errMsg || `New Water Connection procedure failed. Error code: ${errCode}`,
        400
      );
    }

    return {
      success: true,
      errCode,
      message: errMsg || "Application submitted successfully.",
      applicationNumber: outBinds.OUT_APPLINO,
      applicationId: outBinds.OUT_APPLID,
    };
  } catch (error) {
    console.error("NEW WATER CONNECTION SERVICE ERROR:", error);

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Failed to submit New Water Connection application",
      400
    );
  }
}

module.exports = {
  submitNewWaterConnectionService,
};
