const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const frmWaterDisconnectionSchema = z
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
      .regex(/^\d{12}$/, "Aadhaar number must be exactly 12 digits"),
    ownerAadhaarMr: optionalText,
    gender: z.enum(["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O"], {
      error: "Please select Gender",
    }),
    genderMr: optionalText,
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
    mobile: z
      .string()
      .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits"),
    mobileMr: optionalText,

    // B. Water Connection & Property Details
    waterConnectionNumber: requiredText("Water Connection Number", 200),
    waterConnectionNumberMr: optionalText,
    propertyNumber: optionalText,
    propertyNumberMr: optionalText,
    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),

    disconnectionType: z.enum(["Temporary", "Permanent"], {
      error: "Please select Disconnection Type",
    }),
    disconnectionTypeMr: optionalText,
    disconnectionStartDate: requiredText("Disconnection Start Date", 50),
    disconnectionStartDateMr: optionalText,
    disconnectionEndDate: optionalText,
    disconnectionEndDateMr: optionalText,
    plumberNumber: optionalText,
    plumberNumberMr: optionalText,

    // C. Declaration
    declarationAccepted: z.literal(true, {
      error: "Declaration must be accepted",
    }),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (data.disconnectionType === "Temporary") {
      if (!data.disconnectionEndDate.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["disconnectionEndDate"],
          message: "End date is required for temporary disconnection",
        });
      } else if (data.disconnectionEndDate < data.disconnectionStartDate) {
        ctx.addIssue({
          code: "custom",
          path: ["disconnectionEndDate"],
          message: "End date cannot be earlier than start date",
        });
      }
    }
  });

module.exports = {
  frmWaterDisconnectionSchema,
};
