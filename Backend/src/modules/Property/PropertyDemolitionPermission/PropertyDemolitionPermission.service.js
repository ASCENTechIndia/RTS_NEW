const repo = require("./PropertyDemolitionPermission.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Property Demolition Permission application.
 */
async function submitPropertyDemolitionPermissionService(payload) {
  const outBinds = await repo.insertPropertyDemolitionPermission(payload);

  if (outBinds.OUT_ERRCODE !== 9999) {
    throw new AppError(
      outBinds.OUT_ERRMSG ||
        "Failed to submit Property Demolition Permission application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.OUT_ERRCODE,
    message: outBinds.OUT_ERRMSG || "Application submitted successfully.",
    applicationNumber: outBinds.OUT_APPLINO,
    applicationId: outBinds.OUT_APPLID,
  };
}

module.exports = {
  submitPropertyDemolitionPermissionService,
};
