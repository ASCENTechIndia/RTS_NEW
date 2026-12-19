
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./UnoccupiedPropertyTaxExemption.service");
const {
  unoccupiedPropertyTaxExemptionSchema,
} = require("./UnoccupiedPropertyTaxExemption.validation");

const submitUnoccupiedPropertyTaxExemption = asyncHandler(async (req, res) => {
  const validation = unoccupiedPropertyTaxExemptionSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      ok: false,
      error: "Validation failed",
      details: validation.error.flatten(),
    });
  }

  const payload = {
    ...validation.data,

    ulbId: validation.data.ulbId || req.user?.ulbId,
    corpId: validation.data.corpId || req.user?.corpId,
    userId:
      req.user?.id ||
      req.user?.userId ||
      validation.data.userId,
  };

  const result =
    await service.submitUnoccupiedPropertyTaxExemptionService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Unoccupied Property Tax Exemption application submitted successfully"
  );
});

module.exports = {
  submitUnoccupiedPropertyTaxExemption,
};
