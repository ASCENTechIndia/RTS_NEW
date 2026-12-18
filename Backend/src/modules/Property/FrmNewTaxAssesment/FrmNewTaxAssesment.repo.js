const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for New Property Tax Assessment.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertNewPropertyTaxAssessment(payload) {
  console.log("result:", payload);
  return logPropertyFormInsert("NEW PROPERTY TAX ASSESSMENT", payload);
}

module.exports = {
  insertNewPropertyTaxAssessment,
};
