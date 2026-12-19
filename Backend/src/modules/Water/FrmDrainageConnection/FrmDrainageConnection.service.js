
const repo = require("./FrmDrainageConnection.repo");
const { AppError } = require("../../../libs/errors");

async function submitDrainageConnectionService(payload) {
  const outBinds =
    await repo.insertDrainageConnectionApplication(payload);

  if (Number(outBinds.OUT_ERRCODE) !== 9999) {
    throw new AppError(
      outBinds.OUT_ERRMSG ||
        "Failed to submit Drainage Connection application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.OUT_ERRCODE,
    message:
      outBinds.OUT_ERRMSG ||
      "Drainage Connection application submitted successfully.",
    applicationNumber: outBinds.OUT_APPLINO,
    applicationId: outBinds.OUT_APPLID,
  };
}

module.exports = {
  submitDrainageConnectionService,
};
