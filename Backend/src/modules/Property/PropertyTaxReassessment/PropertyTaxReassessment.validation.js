const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const propertyTaxReassessmentSchema = z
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
      .regex(/^\d{12}$/, "Owner Aadhaar must contain exactly 12 digits"),
    ownerAadhaarMr: optionalText,
    gender: requiredText("Gender", 50),
    genderMr: optionalText,
    ownerFullName: requiredText("Owner Full Name", 200),
    ownerFullNameMr: optionalText,
    ownerMobile: z
      .string()
      .regex(/^\d{10}$/, "Owner Mobile number must contain exactly 10 digits"),
    ownerMobileMr: optionalText,
    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    emailMr: optionalText,

    // B. Property and Reassessment Details
    propertyCategory: requiredText("Property category", 100),
    propertyCategoryMr: optionalText,
    reassessmentReasons: z
      .array(z.string())
      .min(1, "Please select at least one Reason for reassessment"),
    reassessmentReasonsMr: z.array(z.string()).optional().default([]),
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,
    propertyAddress: requiredText("Full Address of Property"),
    propertyAddressMr: optionalText,
    latitude: optionalText,
    latitudeMr: optionalText,
    longitude: optionalText,
    longitudeMr: optionalText,
    previousArea: requiredText("Previous area of property", 100),
    previousAreaMr: optionalText,
    revisedArea: requiredText("Total area of revised property", 100),
    revisedAreaMr: optionalText,
    igrOrderNumber: optionalText,
    igrOrderNumberMr: optionalText,

    // C. Change in Use (If Applicable)
    previousUsage: optionalText,
    previousUsageMr: optionalText,
    newUsage: optionalText,
    newUsageMr: optionalText,

    // D. Subdivision Details (If Applicable)
    numberOfSubdivisions: optionalText,
    numberOfSubdivisionsMr: optionalText,

    // E. Self-Declaration
    selfDeclarationAccepted: z.literal(true, {
      error: "Please read and accept the self-declaration",
    }),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (data.reassessmentReasons.includes("changeInUse")) {
      if (!data.previousUsage.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["previousUsage"],
          message: "Previous usage of property is required",
        });
      }
      if (!data.newUsage.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["newUsage"],
          message: "New usage of property is required",
        });
      }
    }

    if (data.reassessmentReasons.includes("subdivision")) {
      const subCount = parseInt(data.numberOfSubdivisions, 10);
      if (Number.isNaN(subCount) || subCount < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["numberOfSubdivisions"],
          message: "Please enter a valid Number of subdivisions",
        });
        return;
      }

      for (let i = 1; i <= Math.min(subCount, 20); i++) {
        if (!String(data[`subdivisionNo_${i}`] || "").trim()) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionNo_${i}`],
            message: `Subdivision No. ${i} is required`,
          });
        }
        if (!String(data[`subdivisionArea_${i}`] || "").trim()) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionArea_${i}`],
            message: `Area of subdivision ${i} is required`,
          });
        }
        if (!String(data[`subdivisionIgr_${i}`] || "").trim()) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionIgr_${i}`],
            message: `IGR Order / Deed / Court Order details for subdivision ${i} is required`,
          });
        }
      }
    }
  });

module.exports = {
  propertyTaxReassessmentSchema,
};
