
const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z.string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const numericValue = (fieldName) =>
  z.preprocess(
    (value) => {
      if (value === undefined || value === null || value === "") {
        return undefined;
      }
      return Number(value);
    },
    z.number({
      error: `${fieldName} must be a number`,
    }).int(`${fieldName} must be an integer`)
      .positive(`${fieldName} must be greater than zero`)
  );

const optionalNumericText = z
  .string()
  .optional()
  .default("")
  .refine(
    (value) =>
      value.trim() === "" || /^\d+(\.\d+)?$/.test(value.trim()),
    "Please enter a valid number"
  );

const dateText = z
  .string()
  .optional()
  .default("")
  .refine(
    (value) =>
      value.trim() === "" ||
      /^\d{4}-\d{2}-\d{2}$/.test(value.trim()),
    "Date must be in YYYY-MM-DD format"
  );

const unoccupiedPropertyTaxExemptionSchema = z
  .object({
    // Backend / application details
    ulbId: numericValue("ULB ID"),
    corpId: z.union([z.string(), z.number()]).optional().default(0),
    serviceId: numericValue("Service ID"),
    userId: requiredText("User ID", 100),
    serviceType: z.string().trim().max(50).optional().default("RTS"),

    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Owner identification
    idType: z.union([z.string(), z.number()]).optional().default(1),

    idNumber: optionalText,

    ownerAadhaar: optionalText,
    ownerAadhaarMr: optionalText,

    ownerName: requiredText("Owner Name", 200),
    ownerNameMr: optionalText,

    gender: z.enum(
      ["Male", "Female", "Other", "MALE", "FEMALE", "OTHER", "M", "F", "O"],
      { error: "Please select Gender" }
    ),

    genderMr: optionalText,

    ownerMobile: z.string()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),

    ownerMobileMr: optionalText,

    ownerEmail: z.union([
      z.literal(""),
      z.string().email("Please enter a valid email address"),
    ]).optional().default(""),

    ownerEmailMr: optionalText,

    // Property details
    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,

    waterNumber: optionalText,
    waterNumberMr: optionalText,

    propertyAddress: requiredText("Property Address"),
    propertyAddressMr: optionalText,

    // Oracle IN_CONSTTYPE
    propertyTypeConstruction: requiredText("Construction Type", 100),
    propertyTypeConstructionMr: optionalText,

    // Oracle IN_USAGE
    propertyUsageType: requiredText("Property Usage", 100),
    propertyUsageTypeMr: optionalText,

    // Electricity details
    electricityCompanyName: optionalText,
    electricityCompanyNameMr: optionalText,
    electricityConsumerNumber: optionalText,
    electricityConsumerNumberMr: optionalText,

    // Vacancy details
    acknowledgementNumber: optionalText,
    acknowledgementNumberMr: optionalText,

    nonOccupancyFrom: dateText,
    nonOccupancyFromMr: optionalText,

    nonOccupancyTo: dateText,
    nonOccupancyToMr: optionalText,

    // Declaration details - frontend fields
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
