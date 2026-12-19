
const { z } = require("zod");

const DEVANAGARI_TO_ASCII = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const normalizeDigits = (value) =>
  String(value ?? "").replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );

const optionalText = z.preprocess(
  (value) => value == null ? "" : String(value).trim(),
  z.string().max(5000, "Maximum 5000 characters allowed")
);

const requiredText = (fieldName, maxLength = 5000) =>
  z.preprocess(
    (value) => value == null ? "" : String(value).trim(),
    z.string()
      .min(1, `${fieldName} is required`)
      .max(maxLength, `${fieldName} is too long`)
  );

const numericCode = (fieldName, allowedValues) =>
  z.preprocess(
    (value) => normalizeDigits(value).trim(),
    z.string().refine(
      (value) =>
        /^\d+$/.test(value) &&
        allowedValues.includes(Number(value)),
      `${fieldName} is invalid`
    )
  );

const newWaterConnectionSchema = z.object({
  // Application Details
  applicationNumber: optionalText,
  applicationDate: optionalText,
  ulbName: optionalText,
  ulbNameMr: optionalText,

  // IDs (middleware can supply these)
  ulbId: z.union([z.string(), z.number()]).optional(),
  userId: z.union([z.string(), z.number()]).optional(),
  serviceId: z.union([z.string(), z.number()]).optional(),

  // Applicant / Owner Details
  identificationType: z.enum(
    ["AADHAAR", "MAHASARATHI", "A", "M", "1", "2"],
    { error: "Please select a valid Identification Type" }
  ).default("AADHAAR"),

  ownerAadhaar: z.preprocess(
    normalizeDigits,
    z.string().regex(
      /^\d{12}$/,
      "Aadhaar must contain exactly 12 digits"
    )
  ),

  ownerAadhaarMr: optionalText,

  ownerName: requiredText("Owner Name", 200),
  ownerNameMr: requiredText("Owner Name in Marathi", 200),

  email: z.preprocess(
    (value) => value == null ? "" : String(value).trim(),
    z.union([
      z.literal(""),
      z.string().email("Please enter a valid email address"),
    ])
  ),

  emailMr: optionalText,

  mobileNumber: z.preprocess(
    normalizeDigits,
    z.string().regex(
      /^\d{10}$/,
      "Mobile number must contain exactly 10 digits"
    )
  ),

  mobileNumberMr: optionalText,

  // Property Details
  propertyNumber: requiredText("Property Number", 200),
  propertyNumberMr: optionalText,

  propertyAddress: requiredText("Property Address"),
  propertyAddressMr: requiredText("Property Address in Marathi"),

  // Connection Details
  connectionUsage: z.enum(
    [
      "RESIDENTIAL",
      "DOMESTIC",
      "COMMERCIAL",
      "INDUSTRIAL",
      "INSTITUTIONAL",
      "OTHER",
      "1",
      "2",
      "3",
      "4",
    ],
    { error: "Please select a valid Connection Usage" }
  ),

  connectionUsageMr: optionalText,

  connectionPurpose: z.enum(
    ["FIRST_TIME", "SIZE_CHANGE", "OTHER", "1", "2", "3"],
    { error: "Please select a valid Connection Purpose" }
  ),

  connectionType: numericCode("Connection Type", [1, 2, 3, 4, 5]),

  tapSize: z.preprocess(
    (value) => normalizeDigits(value).trim(),
    z.string().refine(
      (value) =>
        ["0.5", "0.75", "1", "1.5", "2"].includes(value),
      "Tap size must be one of 0.5, 0.75, 1, 1.5, 2"
    )
  ),

  plumberNumber: requiredText("Plumber Empanelment Number", 200),
  plumberNumberMr: optionalText,

  // Declaration
  declarationAccepted: z.literal(true, {
    error: "Please accept the declaration",
  }),

  ipAddress: optionalText,
}).passthrough();

module.exports = {
  newWaterConnectionSchema,
};
