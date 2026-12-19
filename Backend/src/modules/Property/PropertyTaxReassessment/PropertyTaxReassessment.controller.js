
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyTaxReassessment.service");

const submitPropertyTaxReassessment = asyncHandler(async (req, res) => {
  try {
    const payload = {
      ...req.body,
      ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,
      userId: req.user?.id || req.user?.userId || req.body.userId,
      submittedBy: req.user?.id || null,
      ipAddress:
        req.ip ||
        req.headers["x-forwarded-for"] ||
        "127.0.0.1",
    };

    console.log("PROPERTY TAX REASSESSMENT PAYLOAD:", payload);

    const result =
      await service.submitPropertyTaxReassessmentService(payload);

    return ok(
      res,
      result,
      result.message ||
        "Property Tax Reassessment application submitted successfully"
    );
  } catch (error) {
    console.error("PROPERTY TAX REASSESSMENT ERROR:", error);
    console.error("ERROR MESSAGE:", error.message);
    console.error("ERROR STACK:", error.stack);

    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
});

module.exports = {
  submitPropertyTaxReassessment,
};
