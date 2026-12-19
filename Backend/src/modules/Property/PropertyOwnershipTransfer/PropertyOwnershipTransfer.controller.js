const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyOwnershipTransfer.service");

function summarizeUploadedFiles(files = {}) {
  const summary = {};
  for (const [fieldName, fileList] of Object.entries(files)) {
    summary[fieldName] = (fileList || []).map((file) => ({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    }));
  }
  return summary;
}

const submitPropertyOwnershipTransfer = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,
    corpId: req.body.corpId || req.body.corpid || req.user?.corpId,
    userId: req.user?.id || req.user?.userId || req.body.userId,
    submittedBy: req.user?.id || null,
    ipAddress: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
    uploadedFiles: summarizeUploadedFiles(req.files),
  };

  const result = await service.submitPropertyOwnershipTransferService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Property Ownership Transfer application submitted successfully"
  );
});

module.exports = {
  submitPropertyOwnershipTransfer,
};
