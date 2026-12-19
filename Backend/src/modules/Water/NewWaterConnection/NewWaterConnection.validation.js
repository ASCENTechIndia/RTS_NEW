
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

const newWaterConnectionSchema = z
  .object({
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
    identificationType: z
      .enum(["AADHAAR", "MAHASARATHI", "A", "M", "1", "2"], {
        error: "Please select a valid Identification Type",
      })
      .optional()
      .default("AADHAAR"),

    ownerAadhaar: requiredText("Aadhaar Number / MahaSarathi ID", 30),
    ownerAadhaarMr: optionalText,

    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: requiredText("Owner Name in Marathi", 200),

    email: z.preprocess(
      (value) => (value == null ? "" : String(value).trim()),
      z.union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
    ),

    emailMr: optionalText,

    mobileNumber: z.preprocess(
      normalizeDigits,
      z
        .string()
        .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits")
    ),

    mobileNumberMr: optionalText,

    // Property Details
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,

    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),

    // Connection Details
    connectionUsage: z.preprocess(
      (value) => normalizeDigits(value).trim().toUpperCase(),
      z.enum(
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
      )
    ),

    connectionUsageMr: optionalText,

    connectionPurpose: z.enum(
      ["FIRST_TIME", "SIZE_CHANGE", "OTHER", "1", "2", "3"],
      { error: "Please select a valid Connection Purpose" }
    ),

    connectionType: z
      .union([z.literal(""), numericCode("Connection Type", [1, 2, 3, 4, 5])])
      .optional()
      .default(""),

    tapSize: z.preprocess(
      (value) => normalizeDigits(value).trim(),
      z
        .string()
        .refine(
          (value) => ["0.5", "0.75", "1", "1.5", "2"].includes(value),
          "Tap size must be one of 0.5, 0.75, 1, 1.5, 2"
        )
    ),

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
    const idType = String(data.identificationType || "AADHAAR").toUpperCase();
    const idVal = normalizeDigits(data.ownerAadhaar || "").trim();
    if (["AADHAAR", "A", "1"].includes(idType)) {
      if (!/^\d{12}$/.test(idVal)) {
        ctx.addIssue({
          code: "custom",
          path: ["ownerAadhaar"],
          message: "Aadhaar must contain exactly 12 digits",
        });
      }
    } else if (!/^[A-Za-z0-9]{6,30}$/.test(idVal)) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerAadhaar"],
        message: "Please enter a valid 12-digit Aadhaar Number or MahaSarathi ID",
      });
    }
  });

module.exports = {
  newWaterConnectionSchema,
};
