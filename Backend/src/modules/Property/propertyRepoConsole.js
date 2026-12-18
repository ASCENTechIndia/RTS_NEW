/**
 * Temporary repository helper for Property module forms.
 * Replace each module's repo insert function with real DB / stored-procedure calls later.
 */
function logPropertyFormInsert(formTitle, payload) {
  console.log("\n==============================================");
  console.log(` [PROPERTY REPO INSERT] ${formTitle}`);
  console.log("==============================================");
  console.dir(payload, {
    depth: null,
    colors: true,
    maxArrayLength: null,
  });
  console.log("==============================================\n");

  return {
    success: true,
    applicationNumber: payload?.applicationNumber || `TMP-${Date.now()}`,
    receivedAt: new Date().toISOString(),
  };
}

module.exports = {
  logPropertyFormInsert,
};
