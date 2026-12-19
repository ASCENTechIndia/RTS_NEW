
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmTradeLicenseTransfer.service");

const submitTradeLicenseTransfer = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,

    ulbId:
      req.body.ulbId ??
      req.body.ulbid ??
      req.user?.ulbId,

    userId:
      req.user?.id ??
      req.user?.userId ??
      req.body.userId,

    corpId:
      req.body.corpId ??
      req.user?.corpId,
  };

  const result =
    await service.submitTradeLicenseTransferService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Trade License Transfer application saved successfully."
  );
});

module.exports = {
  submitTradeLicenseTransfer,
};
