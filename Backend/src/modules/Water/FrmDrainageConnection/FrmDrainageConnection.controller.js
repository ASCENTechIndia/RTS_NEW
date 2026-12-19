
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmDrainageConnection.service");

const submitDrainageConnection = asyncHandler(async (req, res) => {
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

    submittedBy:
      req.user?.id ??
      req.body.userId ??
      null,

    ipAddress:
      req.ip ||
      req.headers["x-forwarded-for"] ||
      "127.0.0.1",
  };

  const result =
    await service.submitDrainageConnectionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Drainage Connection application submitted successfully"
  );
});

module.exports = {
  submitDrainageConnection,
};
