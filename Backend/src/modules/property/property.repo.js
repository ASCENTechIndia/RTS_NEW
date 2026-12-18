
const maskAadhaar = (value = "") => {
  if (!value) return "";
  return `XXXX-XXXX-${value.slice(-4)}`;
};

const maskMobile = (value = "") => {
  if (!value) return "";
  return `${"*".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
};

export const logNewAssessment = async (payload) => {
  try {
    const safePayload = {
      ...payload,
      ownerAadhaar: maskAadhaar(payload.ownerAadhaar),
      mobile: maskMobile(payload.mobile),
    };

    console.log("\n========== NEW PROPERTY ASSESSMENT ==========");
    console.log(JSON.stringify(safePayload, null, 2));
    console.log("==============================================\n");

    return {
      success: true,
      message: "Property assessment data received successfully",
    };
  } catch (error) {
    console.error("Property Repository Error:", error.message);
    throw error;
  }
};
