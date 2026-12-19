const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmTreeBranchCutting.service");

const submitTreeBranchCutting = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    ulbId: req.body.ulbId || req.body.ulbid || req.user?.ulbId,
    corpId: req.body.corpId || req.body.corpid || req.user?.corpId,
    userId: req.user?.id || req.user?.userId || req.body.userId,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitTreeBranchCuttingService(payload);

  return ok(
    res,
    result,
    result.message ||
      "Tree Felling / Branch Cutting application submitted successfully"
  );
});

module.exports = {
  submitTreeBranchCutting,
};
