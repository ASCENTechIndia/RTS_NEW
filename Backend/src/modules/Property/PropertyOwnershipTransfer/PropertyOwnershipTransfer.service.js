const repo = require("./PropertyOwnershipTransfer.repo");
const { AppError } = require("../../../libs/errors");

/**
 * Submit Property Ownership Transfer application.
 */
async function submitPropertyOwnershipTransferService(payload) {
  const outBinds = await repo.insertPropertyOwnershipTransfer(payload);

  if (outBinds.out_errcode !== 9999) {
    throw new AppError(
      outBinds.out_ErrMsg ||
        "Failed to submit Property Ownership Transfer application",
      400
    );
  }

  return {
    success: true,
    errCode: outBinds.out_errcode,
    message:
      outBinds.out_ErrMsg ||
      "Ownership Transfer Application Inserted Successfully.",
    applicationNumber: outBinds.out_AppliNo,
    applicationId: outBinds.out_Applid,
  };
}

module.exports = {
  submitPropertyOwnershipTransferService,
};
