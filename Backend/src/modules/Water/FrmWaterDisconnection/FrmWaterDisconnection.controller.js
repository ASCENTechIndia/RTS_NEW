
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmWaterDisconnection.service");

const submitWaterDisconnection = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,

    ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,

    userId: req.user?.id || req.user?.userId || req.body.userId,

    submittedBy: req.user?.id || null,

    ipAddress:
      req.body.ipAddress ||
      req.headers["x-forwarded-for"] ||
      req.ip ||
      "127.0.0.1",
  };

  const result = await service.submitWaterDisconnectionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Water Disconnection application submitted successfully"
  );
});

module.exports = {
  submitWaterDisconnection,
};
