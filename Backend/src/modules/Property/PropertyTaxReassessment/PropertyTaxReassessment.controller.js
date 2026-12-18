const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyTaxReassessment.service");

const submitPropertyTaxReassessment = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitPropertyTaxReassessmentService(payload);

  return ok(
    res,
    result,
    "Property Tax Reassessment application submitted successfully"
  );
});

module.exports = {
  submitPropertyTaxReassessment,
};
