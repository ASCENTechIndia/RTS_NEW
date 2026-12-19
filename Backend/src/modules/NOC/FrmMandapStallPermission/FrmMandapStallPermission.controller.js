
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmMandapStallPermission.service");

const firstNonEmpty = (...vals) =>
  vals.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

const submitMandapStallPermission = asyncHandler(async (req, res) => {
  const body = req.body || {};

  const payload = {
    ...body,

    ulbId: firstNonEmpty(body.ulbId, body.ulbid, req.user?.ulbId, 3),

    corpId: firstNonEmpty(body.corpId, body.corpid, req.user?.corpId, 0),

    serviceId: firstNonEmpty(body.serviceId, body.serviceid, 932),

    userId: firstNonEmpty(
      req.user?.id,
      req.user?.userId,
      body.userId,
      body.submittedBy,
      "0"
    ),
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
