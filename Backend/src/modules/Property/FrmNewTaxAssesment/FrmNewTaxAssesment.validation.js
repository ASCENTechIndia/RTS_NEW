const { z } = require("zod");

/* --------------------------------
   Common Validation
-------------------------------- */

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);


/* --------------------------------
   New Property Tax Assessment Schema
-------------------------------- */

const newPropertyTaxAssessmentSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: z.string().optional().default(""),

    // ULB Details
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Owner Details
    ownerAadhaar: z
      .string()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),

    ownerAadhaarMr: optionalText,

    gender: z.enum(["MALE", "FEMALE", "OTHER"], {
      error: "Please select gender",
    }),

    ownerName: requiredText("Owner name", 200),
    ownerNameMr: optionalText,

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

    // Assessment Details
    assessmentType: z.enum(
      ["OC_RECEIVED", "OC_NOT_RECEIVED", "LAND"],
      {
        error: "Please select assessment type",
      }
    ),

    // Property Details
    propertyAddress: requiredText("Property address"),
    propertyAddressMr: optionalText,

    latitude: z.string().min(1, "Latitude is required"),
    latitudeMr: optionalText,

    longitude: z.string().min(1, "Longitude is required"),
    longitudeMr: optionalText,

    citySurveyNumber: optionalText,
    citySurveyNumberMr: optionalText,

    propertyArea: z
      .string()
      .trim()
      .min(1, "Property area is required"),

    propertyAreaMr: optionalText,

    propertyUsage: requiredText("Property usage", 500),
    propertyUsageMr: optionalText,

    // OC Details
    ocOrderNumber: optionalText,
    ocOrderNumberMr: optionalText,
    ocOrderDate: optionalText,
    ocOrderDateMr: optionalText,

    // CC Details
    ccAvailable: z
      .enum(["", "YES", "NO"])
      .optional()
      .default(""),

    ccNumber: optionalText,
    ccNumberMr: optionalText,

    // Declaration
    declarationAccepted: z.literal(true, {
      error: "Please accept the declaration",
    }),
  })
  .passthrough()

  /* --------------------------------
     Conditional Validation
  -------------------------------- */

  .superRefine((data, ctx) => {
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);
    const propertyArea = Number(data.propertyArea);

    // Latitude Validation
    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Please enter a valid latitude",
      });
    }

    // Longitude Validation
    if (
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["longitude"],
        message: "Please enter a valid longitude",
      });
    }

    // Property Area Validation
    if (!Number.isFinite(propertyArea) || propertyArea <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["propertyArea"],
        message: "Property area must be greater than zero",
      });
    }

    // OC Received
    if (data.assessmentType === "OC_RECEIVED") {
      if (!data.ocOrderNumber.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderNumber"],
          message: "OC Order Number is required",
        });
      }

      if (!data.ocOrderDate.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderDate"],
          message: "OC Order Date is required",
        });
      }
    }

    // OC Not Received
    if (data.assessmentType === "OC_NOT_RECEIVED") {
      if (!data.ccAvailable) {
        ctx.addIssue({
          code: "custom",
          path: ["ccAvailable"],
          message: "Please select CC availability",
        });
      }

      if (
        data.ccAvailable === "YES" &&
        !data.ccNumber.trim()
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["ccNumber"],
          message: "CC Number is required",
        });
      }
    }
  });


module.exports = {
  newPropertyTaxAssessmentSchema,
};