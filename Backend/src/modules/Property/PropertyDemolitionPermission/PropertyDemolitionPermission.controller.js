const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyDemolitionPermission.service");

const submitPropertyDemolitionPermission = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,
    userId: req.user?.id || req.user?.userId || req.body.userId,
    submittedBy: req.user?.id || null,
    ipAddress: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
  };

  const result = await service.submitPropertyDemolitionPermissionService(
    payload
  );

  return ok(
    res,
    result,
    result.message ||
      "Property Demolition Permission application submitted successfully"
  );
});

module.exports = {
  submitPropertyDemolitionPermission,
};
