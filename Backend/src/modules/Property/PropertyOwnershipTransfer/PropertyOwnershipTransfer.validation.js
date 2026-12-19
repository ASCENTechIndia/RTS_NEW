const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const optionalEmail = z
  .union([
    z.literal(""),
    z.string().email("Please enter a valid email address"),
  ])
  .optional()
  .default("");

const numericText = (fieldName) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .refine((value) => Number.isFinite(Number(value)), {
      message: `${fieldName} must be a valid number`,
    });

const propertyOwnershipTransferSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. New Owner / Applicant Details
    identificationType: z
      .enum(["AADHAAR", "MAHASARATHI", "A", "M", "1", "2"])
      .optional()
      .default("AADHAAR"),

    ownerId: requiredText("Owner ID", 100),
    ownerIdMr: optionalText,

    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: requiredText("Owner Name in Marathi", 200),

    gender: z.enum(["MALE", "FEMALE", "OTHER", "M", "F", "O"], {
      error: "Please select Gender",
    }),

    mobileNumber: z
      .string()
      .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number"),

    mobileNumberMr: optionalText,
    email: optionalEmail,
    emailMr: optionalText,

    // B. Property and Transfer Details
    propertyTaxNumber: requiredText("Property Tax Number", 200),
    propertyTaxNumberMr: optionalText,

    existingOwnerName: optionalText,
    existingOwnerNameMr: optionalText,

    transferType: z.enum(
      [
        "SALE",
        "INHERITANCE",
        "GIFT",
        "OTHER",
        "66",
        "68",
        "126",
        "87",
      ],
      {
        error: "Please select a valid Transfer Type",
      }
    ),

    registrationNumber: requiredText(
      "Registration / Certificate / Order Number",
      200
    ),

    registrationNumberMr: optionalText,
    existingDues: optionalText,
    existingDuesMr: optionalText,

    // C. Previous Owner Details
    previousOwnerId: requiredText("Previous Owner ID", 100),
    previousOwnerIdMr: optionalText,

    previousOwnerMobile: z
      .string()
      .regex(
        /^[6-9]\d{9}$/,
        "Please enter a valid 10-digit previous owner mobile number"
      ),

    previousOwnerMobileMr: optionalText,
    previousOwnerEmail: optionalEmail,
    previousOwnerEmailMr: optionalText,

    // D. Property Details
    zoneId: numericText("Zone ID"),
    zoneOffice: requiredText("Zone Office", 100),
    zoneOfficeMr: optionalText,

    propertyUsage: z.enum(
      [
        "RESIDENTIAL",
        "COMMERCIAL",
        "INDUSTRIAL",
        "MIXED",
        "MIXED USE",
        "OTHER",
        "1",
        "2",
        "3",
        "4",
        "5",
      ],
      {
        error: "Please select a valid Property Usage",
      }
    ),

    propertyUsageMr: optionalText,

    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: requiredText("Property Address in Marathi"),

    pinCode: z
      .string()
      .regex(/^\d{6}$/, "Please enter a valid 6-digit PIN Code"),

    pinCodeMr: optionalText,

    landmark: optionalText,
    landmarkMr: optionalText,

    citySurveyNumber: optionalText,
    citySurveyNumberMr: optionalText,

    latitude: numericText("Latitude"),
    latitudeMr: optionalText,

    longitude: numericText("Longitude"),
    longitudeMr: optionalText,

    // E. Utility Connection Details
    electricityConsumerNumber: optionalText,
    electricityConsumerNumberMr: optionalText,

    waterConsumerNumber: requiredText("Water Consumer Number", 100),
    waterConsumerNumberMr: optionalText,

    waterConnectionType: z.enum(
      [
        "RESIDENTIAL",
        "DOMESTIC",
        "COMMERCIAL",
        "INDUSTRIAL",
        "OTHER",
        "1",
        "2",
        "3",
      ],
      {
        error: "Please select a valid Water Connection Type",
      }
    ),

    // G. OTP Verification
    ownerOtp: z
      .string()
      .regex(/^\d{6}$/, "Please enter a valid 6-digit New Owner OTP"),

    ownerOtpMr: optionalText,
    previousOwnerOtp: optionalText,
    previousOwnerOtpMr: optionalText,

    // H. Declaration
    declarationAccepted: z
      .union([z.literal(true), z.literal("true")], {
        error: "Please accept the Self-Declaration and Undertaking",
      })
      .transform(() => true),

    declarationDate: optionalText,
    declarationDateMr: optionalText,
    applicantSignature: optionalText,
    applicantSignatureMr: optionalText,

    // Additional backend fields
    ulbId: numericText("ULB ID"),
    corpId: optionalText,
    userId: requiredText("User ID", 50),
    serviceId: numericText("Service ID"),
    ipAddress: optionalText,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const idType = String(data.identificationType).toUpperCase();

    if (
      ["AADHAAR", "A", "1"].includes(idType) &&
      !/^\d{12}$/.test(data.ownerId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerId"],
        message: "Please enter a valid 12-digit Aadhaar number",
      });
    }

    if (
      ["SALE", "GIFT", "66", "126"].includes(data.transferType) &&
      data.previousOwnerOtp &&
      !/^\d{6}$/.test(data.previousOwnerOtp)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["previousOwnerOtp"],
        message: "Please enter a valid 6-digit Previous Owner OTP",
      });
    }
  });

module.exports = {
  propertyOwnershipTransferSchema,
};