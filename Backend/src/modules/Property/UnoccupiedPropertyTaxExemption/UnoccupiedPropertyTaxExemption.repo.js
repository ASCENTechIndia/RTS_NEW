const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for Unoccupied Property Tax Exemption.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertUnoccupiedPropertyTaxExemption(payload) {
  return logPropertyFormInsert("UNOCCUPIED PROPERTY TAX EXEMPTION", payload);
}

module.exports = {
  insertUnoccupiedPropertyTaxExemption,
};
