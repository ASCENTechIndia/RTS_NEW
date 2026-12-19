const { z } = require("zod");

const optionalText = z
  .string()
  .trim()
  .max(5000)
  .optional()
  .default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const propertyDemolitionPermissionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Backend / Oracle Details
    ulbId: z.coerce.number().int().positive().optional(),
    userId: z.string().trim().optional(),
    serviceId: z.coerce.number().int().positive().optional(),

    // A. Applicant Details
    identificationType: z
      .enum(["AADHAAR", "MAHASARATHI", "A", "M", "1", "2"])
      .optional()
      .default("AADHAAR"),

    applicantAadhaar: requiredText("Applicant Aadhaar Card Number", 50),
    applicantAadhaarMr: optionalText,

    applicantName: requiredText("Applicant Name", 200),
    applicantNameMr: requiredText("Applicant Name in Marathi", 200),

    email: z
      .union([
        z.literal(""),
        z.string().trim().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),

    emailMr: optionalText,

    mobileNumber: z
      .string()
      .trim()
      .regex(/^[0-9]{10}$/, "Please enter a valid 10-digit mobile number"),

    // Keep this as STRING in Zod.
    // Repository converts it to NUMBER for Oracle IN_MOBILENO_MAR.
    mobileNumberMr: optionalText,

    address: requiredText("Address"),
    addressMr: requiredText("Address in Marathi"),

    // B. Property & MahaVastu Proposal Details
    propertyTaxNumber: requiredText("Property Tax Number", 200),
    propertyTaxNumberMr: optionalText,

    referMahaVastu: optionalText,

    projectName: optionalText,
    projectNameMr: optionalText,

    siteAddress: optionalText,
    siteAddressMr: optionalText,

    grossPlotArea: optionalText,
    netPlotArea: optionalText,

    tikkaNumber: optionalText,
    tikkaNumberMr: optionalText,

    builtUpArea: optionalText,

    plotNumber: optionalText,
    plotNumberMr: optionalText,

    finalPlotNumber: optionalText,
    finalPlotNumberMr: optionalText,

    sectorNumber: optionalText,
    sectorNumberMr: optionalText,

    villageName: optionalText,
    villageNameMr: optionalText,

    nodeVillage: optionalText,
    nodeVillageMr: optionalText,

    sectorGaothan: optionalText,
    sectorGaothanMr: optionalText,

    // C. Professional Details
    professionalNameAddress: requiredText("Professional Details"),
    professionalNameAddressMr: requiredText(
      "Professional Details in Marathi"
    ),

    licenceNumber: requiredText("Licence Number", 200),
    licenceNumberMr: optionalText,

    licenceIssueDate: requiredText("Licence Issue Date", 50),

    // D. Demolition Details
    pLineArea: optionalText,

    demolitionReason: requiredText("Demolition Reason"),
    demolitionReasonMr: requiredText("Demolition Reason in Marathi"),

    demolitionStartDate: requiredText("Demolition Start Date", 50),
    demolitionEndDate: requiredText("Demolition End Date", 50),

    // E. Declaration
    declarationAccepted: z.literal(true, {
      error: "Please accept the self-declaration and undertaking",
    }),

    declarationDate: optionalText,
    applicantSignature: optionalText,
    applicantSignatureMr: optionalText,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (
      data.demolitionStartDate &&
      data.demolitionEndDate &&
      data.demolitionEndDate < data.demolitionStartDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["demolitionEndDate"],
        message: "Demolition end date cannot be earlier than start date",
      });
    }
  });

module.exports = {
  propertyDemolitionPermissionSchema,
};