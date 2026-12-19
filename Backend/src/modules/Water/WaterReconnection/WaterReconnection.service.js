const repo = require("./WaterReconnection.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Water Reconnection application.
 */
async function submitWaterReconnectionService(payload) {
  const outBinds = await repo.insertWaterReconnection(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Water Reconnection application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.out_errcode,
    message:
      outBinds.out_ErrMsg ||
      "Water Reconnection Application Inserted Successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitWaterReconnectionService,
};
