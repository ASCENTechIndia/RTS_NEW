const repo = require("./FrmDrainageConnection.repo");
const { AppError } = require("../../../libs/errors");

const submitDrainageConnectionService = async (payload) => {
  const outBinds = await repo.insertDrainageConnectionApplication(payload);

  const errCode = Number(outBinds.OUT_ERRCODE);
  const errMsg = outBinds.OUT_ERRMSG;
  const appliNo = outBinds.OUT_APPLINO;
  const appliId = outBinds.OUT_APPLID;

  if (errCode !== 9999) {
    throw new AppError(
      errMsg || "Failed to submit Drainage Connection application",
      400
    );
  }

  return {
    success: true,
    message: errMsg || "Drainage Connection application submitted successfully",
    applicationNumber: appliNo,
    applicationId: appliId,
  };
};

module.exports = {
  submitDrainageConnectionService,
};