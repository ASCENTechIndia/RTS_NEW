const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./PropertyDemolitionPermission.service");

const submitPropertyDemolitionPermission = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    submittedBy: req.user?.id || null,
  };

  const result = await service.submitPropertyDemolitionPermissionService(
    payload
  );

  return ok(
    res,
    result,
    "Property Demolition Permission application submitted successfully"
  );
});

module.exports = {
  submitPropertyDemolitionPermission,
};
