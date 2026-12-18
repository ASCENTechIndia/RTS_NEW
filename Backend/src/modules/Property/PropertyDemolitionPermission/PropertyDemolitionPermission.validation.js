const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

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

    // A. Applicant Details
    applicantAadhaar: requiredText("Applicant Aadhaar Card Number", 50),
    applicantName: optionalText,
    applicantNameMr: optionalText,
    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    mobileNumber: z
      .string()
      .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number"),
    address: requiredText("Address"),
    addressMr: optionalText,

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
    professionalNameAddress: optionalText,
    professionalNameAddressMr: optionalText,
    licenceNumber: requiredText("Licence Number", 200),
    licenceNumberMr: optionalText,
    licenceIssueDate: optionalText,

    // D. Demolition Details
    pLineArea: optionalText,
    demolitionReason: requiredText("Demolition Reason"),
    demolitionReasonMr: optionalText,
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
