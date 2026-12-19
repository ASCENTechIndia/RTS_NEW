
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./NewWaterConnection.service");

const submitNewWaterConnection = asyncHandler(async (req, res) => {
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

  const result = await service.submitNewWaterConnectionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "New Water Connection application submitted successfully"
  );
});

module.exports = {
  submitNewWaterConnection,
};
