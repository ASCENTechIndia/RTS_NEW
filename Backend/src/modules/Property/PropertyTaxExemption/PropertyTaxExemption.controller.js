const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyTaxExemption.service");

const submitPropertyTaxExemption = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitPropertyTaxExemptionService(payload);

  return ok(
    res,
    result,
    "Property Tax Exemption application submitted successfully"
  );
});

module.exports = {
  submitPropertyTaxExemption,
};
