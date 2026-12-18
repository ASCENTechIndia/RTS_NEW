const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const propertyTaxExemptionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. Owner Details
    ownerAadhaar: z
      .string()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),
    ownerAadhaarMr: optionalText,
    gender: z.enum(["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O"], {
      error: "Please select Applicant Gender",
    }),
    genderMr: optionalText,
    ownerName: requiredText("Owner Full Name", 200),
    ownerNameMr: requiredText("Owner Full Name in Marathi", 200),
    mobile: z
      .string()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
    mobileMr: optionalText,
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
    waterConnectionNumber: requiredText("Water Connection Number", 200),
    waterConnectionNumberMr: optionalText,
    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),
    propertyType: requiredText("Property Type / Construction Type", 200),
    propertyTypeMr: optionalText,
    propertyUsage: requiredText("Property Usage Type", 200),
    propertyUsageMr: optionalText,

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
    declarationAccepted: z.literal(true, {
      error: "Please accept the declaration and undertaking",
    }),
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
