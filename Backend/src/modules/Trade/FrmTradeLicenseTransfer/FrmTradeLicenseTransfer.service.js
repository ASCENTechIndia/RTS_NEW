
const repo = require("./FrmTradeLicenseTransfer.repo");
const { AppError } = require("../../../libs/errors");

async function submitTradeLicenseTransferService(payload) {
  const outBinds =
    await repo.insertTradeLicenseTransferApplication(payload);

  if (Number(outBinds.OUT_ERRCODE) !== 9999) {
    throw new AppError(
      outBinds.OUT_ERRMSG ||
        "Failed to save Trade License Transfer application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.OUT_ERRCODE,
    message:
      outBinds.OUT_ERRMSG ||
      "Trade License Transfer application saved successfully.",
    applicationNumber: outBinds.OUT_APPLINO,
    applicationId: outBinds.OUT_APPLID,
  };
}

module.exports = {
  submitTradeLicenseTransferService,
};
