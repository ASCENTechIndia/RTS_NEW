const repo = require("./NewWaterConnection.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit New Water Connection application.
 */
async function submitNewWaterConnectionService(payload) {
  const outBinds = await repo.insertNewWaterConnection(payload);

  if (outBinds.OUT_ERRCODE !== 9999) {
    throw new AppError(
      outBinds.OUT_ERRMSG ||
        "Failed to submit New Water Connection application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.OUT_ERRCODE,
    message: outBinds.OUT_ERRMSG || "Application submitted successfully.",
    applicationNumber: outBinds.OUT_APPLINO,
    applicationId: outBinds.OUT_APPLID,
  };
}

module.exports = {
  submitNewWaterConnectionService,
};
