const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmNewTaxAssesment.service");

const submitNewPropertyTaxAssessment = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitNewPropertyTaxAssessmentService(payload);

  return ok(
    res,
    result,
    "New Property Tax Assessment application submitted successfully"
  );
});

module.exports = {
  submitNewPropertyTaxAssessment,
};
