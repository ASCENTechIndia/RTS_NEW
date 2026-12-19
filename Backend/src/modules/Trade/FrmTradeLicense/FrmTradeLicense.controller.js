
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmTradeLicense.service");

const submitTradeLicense = asyncHandler(async (req, res) => {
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

  const result = await service.submitTradeLicenseService(payload);

  return ok(
    res,
    result,
    result.message || "Trade License application saved successfully."
  );
});

module.exports = {
  submitTradeLicense,
};
