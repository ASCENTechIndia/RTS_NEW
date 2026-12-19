const repo = require("./FrmWaterDisconnection.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Water Disconnection application.
 */
async function submitWaterDisconnectionService(payload) {
  const outBinds = await repo.insertWaterDisconnection(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Water Disconnection application",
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
  submitWaterDisconnectionService,
};
