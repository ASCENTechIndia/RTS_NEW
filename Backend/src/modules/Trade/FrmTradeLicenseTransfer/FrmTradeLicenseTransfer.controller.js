
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmTradeLicenseTransfer.service");

const submitTradeLicenseTransfer = asyncHandler(async (req, res) => {
  const body = req.body || {};

  const payload = {
    ...body,

    appNo: body.applicationNo ?? body.appNo,

    ulbId:
      body.ulbId ??
      body.ulbid ??
      req.user?.ulbId,

    corpId:
      body.corpId ??
      body.corpid ??
      req.user?.corpId,

    userId:
      req.user?.id ??
      req.user?.userId ??
      body.userId,

    transferType:
      body.transferType,

    licenseNo:
      body.licenseNo,

    oldHolderName:
      body.oldHolderName,

    idNumber:
      body.aadhaarNumber ??
      body.idNumber,

    applicantName:
      body.applicantName,

    gender:
      body.gender,

    address:
      body.address,

    addressMr:
      body.addressMr,

    mobileNumber:
      body.mobile ??
      body.mobileNumber,

    email:
      body.email,

    partnerCount:
      body.partnerCount,

    partnerNames:
      body.partnerNames,

    partnerAadhaars:
      body.partnerAadhaars ??
      body.partnerAadhaarsNumber,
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
