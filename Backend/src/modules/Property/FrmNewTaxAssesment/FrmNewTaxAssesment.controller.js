
const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");

const service = require("./FrmNewTaxAssesment.service");

const submitNewPropertyTaxAssessment = asyncHandler(
  async (req, res) => {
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
      await service.submitNewPropertyTaxAssessmentService(payload);

    return ok(
      res,
      result,
      result.message ||
        "New Property Tax Assessment application submitted successfully"
    );
  }
);

module.exports = {
  submitNewPropertyTaxAssessment,
};
