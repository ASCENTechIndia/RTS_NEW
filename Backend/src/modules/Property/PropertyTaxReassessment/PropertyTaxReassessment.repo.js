const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for Property Tax Reassessment.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertPropertyTaxReassessment(payload) {
  return logPropertyFormInsert("PROPERTY TAX REASSESSMENT", payload);
}

module.exports = {
  insertPropertyTaxReassessment,
};
