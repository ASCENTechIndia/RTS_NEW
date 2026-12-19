
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmTradeLicense.service");

const submitTradeLicense = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,

    // Normalize Postman fields to repository fields
    appNo: req.body.applicationNo ?? req.body.appNo,

    appType: req.body.applicationType ?? req.body.appType,

    idNumber: req.body.aadhaarNumber ?? req.body.idNumber,

    mobileNumber: req.body.mobile ?? req.body.mobileNumber,

    ulbId:
      req.body.ulbId ??
      req.body.ulbid ??
      req.user?.ulbId,

    corpId:
      req.body.corpId ??
      req.user?.corpId,

    userId:
      req.user?.id ??
      req.user?.userId ??
      req.body.userId,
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
