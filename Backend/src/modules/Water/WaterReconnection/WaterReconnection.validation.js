const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const waterReconnectionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. Owner Details
    ownerAadhaar: z
      .string()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),
    ownerAadhaarMr: optionalText,
    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: requiredText("Owner Name in Marathi", 200),
    gender: z.enum(["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O"], {
      error: "Please select Gender",
    }),
    genderMr: optionalText,
    mobile: z
      .string()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
    mobileMr: optionalText,
    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    emailMr: optionalText,

    // B. Property and Water Reconnection Details
    waterConnectionNumber: requiredText("Water Connection Number", 200),
    waterConnectionNumberMr: optionalText,
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,
    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),
    plumberNumber: optionalText,
    plumberNumberMr: optionalText,

    // C. Self Declaration
    declarationAccepted: z.literal(true, {
      error: "Please accept the declaration and undertaking",
    }),
  })
  .passthrough();

module.exports = {
  waterReconnectionSchema,
};
