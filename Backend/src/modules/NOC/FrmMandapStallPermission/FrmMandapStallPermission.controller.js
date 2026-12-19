
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmMandapStallPermission.service");

const submitMandapStallPermission = asyncHandler(async (req, res) => {
  const body = req.body || {};

  const payload = {
    ...body,

    ulbId:
      body.ulbId ??
      body.ulbid ??
      req.user?.ulbId,

    corpId:
      body.corpId ??
      body.corpid ??
      req.user?.corpId,

    serviceId:
      body.serviceId ??
      body.serviceid,

    userId:
      req.user?.id ??
      req.user?.userId ??
      body.userId ??
      body.submittedBy,
  };

  const result =
    await service.submitMandapStallPermissionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Mandap / Stall Permission application submitted successfully."
  );
});

module.exports = {
  submitMandapStallPermission,
};
