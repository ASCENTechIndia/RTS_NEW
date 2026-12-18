const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const VALID_TAP_SIZES = [0.5, 0.75, 1, 1.5, 2];

const newWaterConnectionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Applicant / Owner Details
    identificationType: z
      .enum(["AADHAAR", "MAHASARATHI", "A", "M", "1", "2"])
      .optional()
      .default("AADHAAR"),
    ownerAadhaar: z
      .string()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),
    ownerAadhaarMr: optionalText,
    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: requiredText("Owner Name in Marathi", 200),
    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    emailMr: optionalText,
    mobileNumber: z
      .string()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
    mobileNumberMr: optionalText,

    // Property & Connection Details
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,
    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),
    connectionUsage: requiredText("Connection Usage", 100),
    connectionUsageMr: optionalText,
    connectionPurpose: z.enum(
      ["FIRST_TIME", "SIZE_CHANGE", "OTHER", "1", "2", "3"],
      {
        error: "Please select Purpose of Water Connection",
      }
    ),
    connectionType: optionalText,
    tapSize: z.union([z.string(), z.number()]).refine(
      (val) => VALID_TAP_SIZES.includes(Number(val)),
      { message: "Tap size must be one of 0.5, 0.75, 1, 1.5, 2" }
    ),
    plumberNumber: requiredText("Plumber Empanelment Number", 200),
    plumberNumberMr: optionalText,

    // Declaration
    declarationAccepted: z.literal(true, {
      error: "Please accept the declaration",
    }),
  })
  .passthrough();

module.exports = {
  newWaterConnectionSchema,
};
