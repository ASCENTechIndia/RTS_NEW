
const { z } = require("zod");

const DEVANAGARI_TO_ASCII = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function normalizeDigits(value) {
  if (typeof value !== "string") return value;

  return value.replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit] ?? digit
  );
}

const optionalText = z
  .string()
  .max(5000)
  .optional()
  .default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const aadhaarSchema = z.preprocess(
  (value) => normalizeDigits(String(value ?? "")),
  z.string().regex(
    /^\d{12}$/,
    "Owner Aadhaar must contain exactly 12 digits"
  )
);

const mobileSchema = z.preprocess(
  (value) => normalizeDigits(String(value ?? "")),
  z.string().regex(
    /^[6-9]\d{9}$/,
    "Owner Mobile number must contain exactly 10 valid digits"
  )
);

const optionalNumericText = z
  .string()
  .optional()
  .default("")
  .refine(
    (value) =>
      value.trim() === "" ||
      /^-?\d+(\.\d+)?$/.test(normalizeDigits(value)),
    "Please enter a valid number"
  );

const propertyTaxReassessmentSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // Backend Details
    ulbId: z.union([z.string(), z.number()]).optional(),
    userId: optionalText,
    serviceId: z.union([z.string(), z.number()]).optional(),
    ipAddress: optionalText,

    // A. Owner Details
    ownerAadhaar: aadhaarSchema,
    ownerAadhaarMr: optionalText,

    gender: z.enum(
      [
        "Male",
        "Female",
        "Other",
        "MALE",
        "FEMALE",
        "OTHER",
        "male",
        "female",
        "other",
        "M",
        "F",
        "O",
      ],
      {
        error: "Please select Gender",
      }
    ),

    genderMr: optionalText,

    ownerFullName: requiredText("Owner Full Name", 200),
    ownerFullNameMr: requiredText(
      "Owner Full Name in Marathi",
      200
    ),

    ownerMobile: mobileSchema,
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
    propertyCategory: z.enum(
      [
        "Construction",
        "Land",
        "CONSTRUCTION",
        "LAND",
        "construction",
        "land",
        "C",
        "L",
      ],
      {
        error: "Please select Property category",
      }
    ),

    propertyCategoryMr: optionalText,

    reassessmentReasons: z
      .array(z.string().trim().min(1))
      .min(1, "Please select at least one Reason for reassessment"),

    reassessmentReasonsMr: z
      .array(z.string())
      .optional()
      .default([]),

    propertyNumber: requiredText("Property Number", 200),
    propertyNumberMr: optionalText,

    propertyAddress: requiredText("Full Address of Property"),
    propertyAddressMr: requiredText(
      "Full Address of Property in Marathi"
    ),

    latitude: optionalNumericText,
    latitudeMr: optionalText,

    longitude: optionalNumericText,
    longitudeMr: optionalText,

    previousArea: requiredText("Previous area of property", 100),
    previousAreaMr: optionalText,

    revisedArea: requiredText(
      "Total area of revised property",
      100
    ),
    revisedAreaMr: optionalText,

    igrOrderNumber: optionalText,
    igrOrderNumberMr: optionalText,

    // C. Change in Use
    previousUsage: optionalText,
    previousUsageMr: optionalText,
    newUsage: optionalText,
    newUsageMr: optionalText,

    // D. Subdivision Details
    numberOfSubdivisions: optionalText,
    numberOfSubdivisionsMr: optionalText,

    // E. Self-Declaration
    selfDeclarationAccepted: z.literal(true, {
      error: "Please read and accept the self-declaration",
    }),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const previousArea = Number(
      normalizeDigits(data.previousArea)
    );

    if (
      !Number.isFinite(previousArea) ||
      previousArea <= 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["previousArea"],
        message: "Previous Property Area must be greater than zero",
      });
    }

    const revisedArea = Number(
      normalizeDigits(data.revisedArea)
    );

    if (
      !Number.isFinite(revisedArea) ||
      revisedArea <= 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["revisedArea"],
        message: "Revised Property Area must be greater than zero",
      });
    }

    if (data.latitude.trim()) {
      const latitude = Number(normalizeDigits(data.latitude));

      if (
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["latitude"],
          message: "Invalid Latitude",
        });
      }
    }

    if (data.longitude.trim()) {
      const longitude = Number(normalizeDigits(data.longitude));

      if (
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["longitude"],
          message: "Invalid Longitude",
        });
      }
    }

    // Change in property usage
    if (data.reassessmentReasons.includes("changeInUse")) {
      if (!data.previousUsage.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["previousUsage"],
          message: "Previous usage of property is required",
        });
      }

      const allowedUsages = [
        "Residential",
        "Commercial",
        "Industrial",
        "Mixed Use",
        "Other",
      ];

      if (!allowedUsages.includes(data.newUsage.trim())) {
        ctx.addIssue({
          code: "custom",
          path: ["newUsage"],
          message: "Invalid New Property Usage",
        });
      }
    }

    // Property subdivision
    if (data.reassessmentReasons.includes("subdivision")) {
      const count = Number(
        normalizeDigits(data.numberOfSubdivisions)
      );

      if (
        !Number.isInteger(count) ||
        count < 1 ||
        count > 20
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["numberOfSubdivisions"],
          message: "Subdivision Count must be between 1 and 20",
        });
      } else {
        for (let i = 1; i <= count; i++) {
          if (!String(data[`subdivisionNo_${i}`] || "").trim()) {
            ctx.addIssue({
              code: "custom",
              path: [`subdivisionNo_${i}`],
              message: `Subdivision No. ${i} is required`,
            });
          }

          const subdivisionArea = Number(
            normalizeDigits(
              String(data[`subdivisionArea_${i}`] || "")
            )
          );

          if (
            !String(data[`subdivisionArea_${i}`] || "").trim() ||
            !Number.isFinite(subdivisionArea) ||
            subdivisionArea <= 0
          ) {
            ctx.addIssue({
              code: "custom",
              path: [`subdivisionArea_${i}`],
              message: `Valid area of subdivision ${i} is required`,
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
    }
  });

module.exports = {
  propertyTaxReassessmentSchema,
};
