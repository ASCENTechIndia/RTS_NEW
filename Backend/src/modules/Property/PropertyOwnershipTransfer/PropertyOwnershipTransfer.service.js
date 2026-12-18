const repo = require("./PropertyOwnershipTransfer.repo");

/**
 * Submit Property Ownership Transfer application.
 */
async function submitPropertyOwnershipTransferService(payload) {
  const result = await repo.insertPropertyOwnershipTransfer(payload);

  return {
    success: true,
    message:
      "Property Ownership Transfer application submitted successfully",
    data: result,
  };
}

module.exports = {
  submitPropertyOwnershipTransferService,
};
