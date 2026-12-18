const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const unoccupiedPropertyTaxExemptionSchema = z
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
    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: optionalText,
    gender: z.enum(["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O", "1", "2", "3"], {
      error: "Please select Gender",
    }),
    genderMr: optionalText,
    ownerMobile: z
      .string()
      .regex(/^\d{10}$/, "Owner Mobile number must contain exactly 10 digits"),
    ownerMobileMr: optionalText,
    ownerEmail: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    ownerEmailMr: optionalText,

    // B. Property Details
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,
    waterNumber: optionalText,
    waterNumberMr: optionalText,
    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: optionalText,
    propertyTypeConstruction: optionalText,
    propertyTypeConstructionMr: optionalText,
    propertyUsageType: optionalText,
    propertyUsageTypeMr: optionalText,
    electricityCompanyName: optionalText,
    electricityCompanyNameMr: optionalText,
    electricityConsumerNumber: optionalText,
    electricityConsumerNumberMr: optionalText,

    // C. Intimation and Vacancy Details
    acknowledgementNumber: optionalText,
    acknowledgementNumberMr: optionalText,
    nonOccupancyFrom: optionalText,
    nonOccupancyFromMr: optionalText,
    nonOccupancyTo: optionalText,
    nonOccupancyToMr: optionalText,

    // D. Self-Declaration
    declarantName: optionalText,
    declarantNameMr: optionalText,
    declarantAge: optionalText,
    declarantAgeMr: optionalText,
    declarantResidingAt: optionalText,
    declarantResidingAtMr: optionalText,
    upicNumber: optionalText,
    upicNumberMr: optionalText,
    declarationPropertyAddress: optionalText,
    declarationPropertyAddressMr: optionalText,
    declarationPropertyOwnerName: optionalText,
    declarationPropertyOwnerNameMr: optionalText,
    declarationPropertyType: optionalText,
    declarationPropertyTypeMr: optionalText,
    carpetArea: optionalText,
    carpetAreaMr: optionalText,
    declarationDate: optionalText,
    declarationDateMr: optionalText,
    declarationFullName: optionalText,
    declarationFullNameMr: optionalText,
    declarationMobile: optionalText,
    declarationMobileMr: optionalText,
    declarationPropertyNumber: optionalText,
    declarationPropertyNumberMr: optionalText,

    selfDeclarationAccepted: z.literal(true, {
      error: "Please read and accept the self-declaration",
    }),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (
      data.nonOccupancyFrom &&
      data.nonOccupancyTo &&
      data.nonOccupancyFrom > data.nonOccupancyTo
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["nonOccupancyTo"],
        message: "Vacancy From Date cannot be greater than To Date",
      });
    }
  });

module.exports = {
  unoccupiedPropertyTaxExemptionSchema,
};
