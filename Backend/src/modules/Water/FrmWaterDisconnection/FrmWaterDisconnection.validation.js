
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

const optionalId = z.union([
  z.string().trim().min(1),
  z.number().finite(),
]).optional();

const dateString = (fieldName, required = false) =>
  z.preprocess(
    (value) => value == null ? "" : String(value).trim(),
    z.string().superRefine((value, ctx) => {
      if (!value && !required) return;

      if (!value) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldName} is required`,
        });
        return;
      }

      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

      if (!match) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldName} must be in YYYY-MM-DD format`,
        });
        return;
      }

      const [, year, month, day] = match;
      const date = new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day))
      );

      if (
        date.getUTCFullYear() !== Number(year) ||
        date.getUTCMonth() !== Number(month) - 1 ||
        date.getUTCDate() !== Number(day)
      ) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldName} is not a valid date`,
        });
      }
    })
  );

const frmWaterDisconnectionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // IDs (can be supplied by auth middleware)
    ulbId: optionalId,
    userId: optionalId,
    serviceId: optionalId,

    // Owner Details
    ownerAadhaar: z.preprocess(
      normalizeDigits,
      z.string().regex(
        /^\d{12}$/,
        "Aadhaar number must be exactly 12 digits"
      )
    ),

    ownerAadhaarMr: optionalText,

    gender: z.enum(
      ["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O"],
      { error: "Please select a valid Gender" }
    ),

    genderMr: optionalText,

    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: requiredText("Owner Name in Marathi", 200),

    mobile: z.preprocess(
      normalizeDigits,
      z.string().regex(
        /^\d{10}$/,
        "Mobile number must be exactly 10 digits"
      )
    ),

    mobileMr: optionalText,

    email: z.preprocess(
      (value) => value == null ? "" : String(value).trim(),
      z.union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
    ),

    emailMr: optionalText,

    // Water Connection & Property Details
    waterConnectionNumber: requiredText(
      "Water Connection Number",
      200
    ),

    waterConnectionNumberMr: optionalText,

    propertyNumber: optionalText,
    propertyNumberMr: optionalText,

    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),

    disconnectionType: z.enum(
      ["Temporary", "Permanent"],
      { error: "Please select Disconnection Type" }
    ),

    disconnectionTypeMr: optionalText,

    disconnectionStartDate: dateString(
      "Disconnection Start Date",
      true
    ),

    disconnectionStartDateMr: optionalText,

    disconnectionEndDate: dateString(
      "Disconnection End Date",
      false
    ),

    disconnectionEndDateMr: optionalText,

    plumberNumber: optionalText,
    plumberNumberMr: optionalText,

    // Declaration
    declarationAccepted: z.literal(true, {
      error: "Please accept the declaration",
    }),

    ipAddress: optionalText,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (data.disconnectionType === "Temporary") {
      if (!data.disconnectionEndDate) {
        ctx.addIssue({
          code: "custom",
          path: ["disconnectionEndDate"],
          message: "End Date is required for Temporary disconnection",
        });
      } else if (
        data.disconnectionEndDate < data.disconnectionStartDate
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["disconnectionEndDate"],
          message: "End Date cannot be earlier than Start Date",
        });
      }
    }

    if (
      data.disconnectionType === "Permanent" &&
      data.disconnectionEndDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["disconnectionEndDate"],
        message: "End Date must be empty for Permanent disconnection",
      });
    }
  });

module.exports = {
  frmWaterDisconnectionSchema,
};
