const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for Property Tax Exemption.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertPropertyTaxExemption(payload) {
  return logPropertyFormInsert("PROPERTY TAX EXEMPTION", payload);
}

module.exports = {
  insertPropertyTaxExemption,
};
