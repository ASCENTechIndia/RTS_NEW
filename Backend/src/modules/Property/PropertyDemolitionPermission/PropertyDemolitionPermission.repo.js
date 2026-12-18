const { logPropertyFormInsert } = require("../propertyRepoConsole");

/**
 * Placeholder insert procedure for Property Demolition Permission.
 * Replace with actual database / stored-procedure call when repo is ready.
 */
async function insertPropertyDemolitionPermission(payload) {
  return logPropertyFormInsert("PROPERTY DEMOLITION PERMISSION", payload);
}

module.exports = {
  insertPropertyDemolitionPermission,
};
