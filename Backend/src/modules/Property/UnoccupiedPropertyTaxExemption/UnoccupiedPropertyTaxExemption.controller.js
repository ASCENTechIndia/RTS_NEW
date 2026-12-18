const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./UnoccupiedPropertyTaxExemption.service");

const submitUnoccupiedPropertyTaxExemption = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitUnoccupiedPropertyTaxExemptionService(
    payload
  );

  return ok(
    res,
    result,
    "Unoccupied Property Tax Exemption application submitted successfully"
  );
});

module.exports = {
  submitUnoccupiedPropertyTaxExemption,
};
