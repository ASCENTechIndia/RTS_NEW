const repo = require("./PropertyDemolitionPermission.repo");

/**
 * Submit Property Demolition Permission application.
 */
async function submitPropertyDemolitionPermissionService(payload) {
  const result = await repo.insertPropertyDemolitionPermission(payload);

  return {
    success: true,
    message:
      "Property Demolition Permission application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitPropertyDemolitionPermissionService,
};
