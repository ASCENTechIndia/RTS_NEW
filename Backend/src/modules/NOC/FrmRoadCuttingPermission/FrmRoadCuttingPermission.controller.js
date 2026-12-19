const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmRoadCuttingPermission.service");

const submitRoadCuttingPermission = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,

    ulbId: req.body.ulbId ?? req.body.ulbid ?? req.user?.ulbId,
    corpId: req.body.corpId ?? req.body.corpid ?? req.user?.corpId,
    serviceId: req.body.serviceId ?? req.body.serviceid ?? 5015,

    userId:
      req.user?.id ??
      req.user?.userId ??
      req.body.userId ??
      req.body.submittedBy,
  };

  const result =
    await service.submitRoadCuttingPermissionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Road Cutting Permission application submitted successfully"
  );
});

module.exports = {
  submitRoadCuttingPermission,
};