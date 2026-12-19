
const repo = require("./FrmWaterDisconnection.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Water Disconnection application.
 */
async function submitWaterDisconnectionService(payload) {
  try {
    const outBinds = await repo.insertWaterDisconnection(payload);

    console.log("WATER DISCONNECTION OUT BINDS:", outBinds);

    // Oracle OUT bind names
    const errCode = Number(outBinds.OUT_ERRCODE);
    const errMsg = outBinds.OUT_ERRMSG;
    const appliNo = outBinds.OUT_APPLINO;
    const applId = outBinds.OUT_APPLID;

    if (errCode !== 9999) {
      throw new AppError(
        errMsg || `Water Disconnection procedure failed. Error code: ${errCode}`,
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
  } catch (error) {
    console.error("WATER DISCONNECTION SERVICE ERROR:", error);

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Failed to submit Water Disconnection application",
      400
    );
  }
}

module.exports = {
  submitWaterDisconnectionService,
};
