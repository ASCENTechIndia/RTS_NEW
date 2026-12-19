const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmMandapStallPermission.service");

const submitMandapStallPermission = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,
    corpId: req.body.corpId || req.body.corpid || req.user?.corpId,
    userId: req.user?.id || req.user?.userId || req.body.userId,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitMandapStallPermissionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Mandap / Stall Permission application submitted successfully"
  );
});

module.exports = {
  submitMandapStallPermission,
};
