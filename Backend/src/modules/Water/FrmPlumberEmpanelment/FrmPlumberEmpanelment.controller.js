
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmPlumberEmpanelment.service");

const submitPlumberEmpanelment = asyncHandler(async (req, res) => {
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

    ipAddress:
      req.ip ||
      req.headers["x-forwarded-for"] ||
      "127.0.0.1",
  };

  const result =
    await service.submitPlumberEmpanelmentService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Plumber Empanelment application submitted successfully."
  );
});

module.exports = {
  submitPlumberEmpanelment,
};
