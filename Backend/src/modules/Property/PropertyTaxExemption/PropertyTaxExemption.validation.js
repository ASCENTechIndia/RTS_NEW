
const { z } = require("zod");

const DEVANAGARI_TO_ASCII = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function normalizeDigits(value) {
  if (typeof value !== "string") return value;

  return value.replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit] ?? digit
  );
}

const optionalText = z
  .string()
  .max(5000)
  .optional()
  .default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const numericString = (fieldName) =>
  z.preprocess(
    normalizeDigits,
    z
      .string()
      .trim()
      .regex(/^\d+$/, `${fieldName} must contain only digits`)
  );

const optionalNumericCode = z
  .string()
  .optional()
  .default("")
  .refine(
    (value) => value === "" || /^\d+$/.test(normalizeDigits(value)),
    "Must be a numeric code"
  );

const propertyTaxExemptionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Backend Details
    ulbId: z.union([z.string(), z.number()]).optional(),
    userId: optionalText,
    serviceId: z.union([z.string(), z.number()]).optional(),
    ipAddress: optionalText,

    // A. Owner Details
    ownerAadhaar: z.preprocess(
      normalizeDigits,
      z
        .string()
        .trim()
        .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits")
    ),

    ownerAadhaarMr: optionalText,

    gender: z.enum(
      [
        "Male",
        "Female",
        "Other",
        "MALE",
        "FEMALE",
        "OTHER",
        "male",
        "female",
        "other",
        "M",
        "F",
        "O",
      ],
      {
        error: "Please select Applicant Gender",
      }
    ),

    genderMr: optionalText,

    ownerName: requiredText("Owner Full Name", 200),
    ownerNameMr: requiredText("Owner Full Name in Marathi", 200),

    mobile: numericString("Mobile Number").refine(
      (value) => /^[6-9]\d{9}$/.test(value),
      "Mobile number must contain exactly 10 valid digits"
    ),

    mobileMr: z.preprocess(
      (value) => {
        if (value === undefined || value === null || value === "") {
          return "";
        }
        return normalizeDigits(String(value));
      },
      z.union([
        z.literal(""),
        z.string().regex(/^\d{10}$/, "Marathi mobile must contain 10 digits"),
      ])
    ),

    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid Email ID"),
      ])
      .optional()
      .default(""),

    emailMr: optionalText,

    // B. Property Details
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,

    waterConnectionNumber: requiredText(
      "Water Connection Number",
      200
    ),

    waterConnectionNumberMr: optionalText,

    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),

    propertyType: requiredText(
      "Property Type / Construction Type",
      200
    ),

    // Oracle IN_PROPERTYTYPE_MAR is NUMBER.
    propertyTypeMr: optionalNumericCode,

    propertyUsage: requiredText("Property Usage Type", 200),

    // Oracle IN_USAGETYPE_MAR is NUMBER.
    propertyUsageMr: optionalNumericCode,

    // C. Exemption Reason
    exemptionReason: z.enum(
      [
        "PUBLIC_CHARITABLE_TRUST",
        "ECOLOGICAL_SCHEME",
        "EX_SERVICEMAN",
        "OTHER",
        "1",
        "2",
        "3",
        "4",
      ],
      {
        error: "Please select Reason for Exemption",
      }
    ),

    exemptionReasonMr: optionalText,
    otherReason: optionalText,
    otherReasonMr: optionalText,

    // D. Declaration
    declarationAccepted: z
      .union([
        z.literal(true),
        z.literal("true"),
        z.literal("Y"),
      ])
      .transform(() => true),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (
      ["OTHER", "4"].includes(data.exemptionReason) &&
      !data.otherReason.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherReason"],
        message: "Please specify Other Exemption Reason",
      });
    }
  });

module.exports = {
  propertyTaxExemptionSchema,
};
