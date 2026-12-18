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
    submittedBy: req.user?.id || null,
    uploadedFiles: summarizeUploadedFiles(req.files),
  };

  const result = await service.submitPropertyOwnershipTransferService(payload);

  return ok(
    res,
    result,
    "Property Ownership Transfer application submitted successfully"
  );
});

module.exports = {
  submitPropertyOwnershipTransfer,
};
