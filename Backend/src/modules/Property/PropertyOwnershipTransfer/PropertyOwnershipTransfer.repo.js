const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for Property Ownership Transfer.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertPropertyOwnershipTransfer(payload) {
  return logPropertyFormInsert("PROPERTY OWNERSHIP TRANSFER", payload);
}

module.exports = {
  insertPropertyOwnershipTransfer,
};
