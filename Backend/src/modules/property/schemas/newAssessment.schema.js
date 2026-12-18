
import { z } from "zod";

// Common optional field
const optionalText = z.string().optional().default("");

// Required text field
const requiredText = (message) =>
  z.string().trim().min(1, message);

// Numeric string validation
const numericString = (message) =>
  z
    .string()
    .trim()
    .min(1, message)
    .refine((value) => Number.isFinite(Number(value)), message);

export const newAssessmentSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Owner Details
    ownerAadhaar: z
      .string()
      .trim()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),

    ownerAadhaarMr: optionalText,

    gender: z.enum(["MALE", "FEMALE", "OTHER"], {
      error: "Please select Owner Gender",
    }),

    ownerName: requiredText("Please enter Owner Full Name"),
    ownerNameMr: optionalText,

    mobile: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),

    mobileMr: optionalText,

    email: z
      .string()
      .trim()
      .email("Please enter a valid Email ID")
      .or(z.literal("")),

    emailMr: optionalText,

    // Property Details
    assessmentType: z.enum(
      ["OC_RECEIVED", "OC_NOT_RECEIVED", "LAND"],
      {
        error: "Please select Assessment Type",
      }
    ),

    propertyAddress: requiredText("Please enter Property Address"),
    propertyAddressMr: optionalText,

    latitude: numericString("Please enter a valid Property Latitude"),
    latitudeMr: optionalText,

    longitude: numericString("Please enter a valid Property Longitude"),
    longitudeMr: optionalText,

    citySurveyNumber: optionalText,
    citySurveyNumberMr: optionalText,

    propertyArea: numericString("Please enter a valid Property Area")
      .refine((value) => Number(value) > 0, "Property Area must be greater than 0"),

    propertyAreaMr: optionalText,

    propertyUsage: requiredText("Please enter Use of Property"),
    propertyUsageMr: optionalText,

    // OC / CC Details
    ocOrderNumber: optionalText,
    ocOrderNumberMr: optionalText,
    ocOrderDate: optionalText,

    ccAvailable: z.enum(["YES", "NO", ""]).optional().default(""),
    ccNumber: optionalText,
    ccNumberMr: optionalText,

    // Declaration
    declarationAccepted: z
      .boolean()
      .refine((value) => value === true, {
        message: "Please accept the declaration",
      }),
  })
  .superRefine((data, ctx) => {
    // OC Received: OC number and date are mandatory
    if (data.assessmentType === "OC_RECEIVED") {
      if (!data.ocOrderNumber.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderNumber"],
          message: "Please enter OC Order Number",
        });
      }

      if (!data.ocOrderDate) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderDate"],
          message: "Please enter OC Order Date",
        });
      }
    }

    // OC Not Received: CC availability is mandatory
    if (data.assessmentType === "OC_NOT_RECEIVED") {
      if (!data.ccAvailable) {
        ctx.addIssue({
          code: "custom",
          path: ["ccAvailable"],
          message: "Please select whether CC is available",
        });
      }

      // CC Number is mandatory only when CC is available
      if (data.ccAvailable === "YES" && !data.ccNumber.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["ccNumber"],
          message: "Please enter CC Number",
        });
      }
    }
  });
