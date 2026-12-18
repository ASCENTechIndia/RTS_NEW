const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const frmMandapStallPermissionSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationDate: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. Applicant / Authorised Person Details
    identificationType: z.enum(["AADHAAR", "MAHASARATHI", "1", "2"], {
      error: "Please select Identification Type",
    }),
    applicantId: requiredText("Aadhaar / MahaSarathi ID", 100),
    applicantIdMr: optionalText,
    gender: z.enum(["MALE", "FEMALE", "OTHER", "1", "2", "3"], {
      error: "Please select Gender",
    }),
    applicantName: requiredText("Applicant Name", 200),
    applicantNameMr: optionalText,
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

    // B. Mandap / Stall Details
    mandapAddress: requiredText("Mandap / Stall Address"),
    mandapAddressMr: optionalText,
    googleMapsLink: requiredText("Google Maps Location Link", 1000),
    googleMapsLinkMr: optionalText,
    purpose: z.enum(
      [
        "EXHIBITION",
        "FIRECRACKER_STALL",
        "FESTIVAL",
        "CULTURAL_PROGRAMME",
        "OTHER",
        "1",
        "2",
        "3",
        "4",
        "5",
      ],
      {
        error: "Please select Purpose",
      }
    ),
    otherPurpose: optionalText,
    otherPurposeMr: optionalText,
    length: z.union([z.string(), z.number()]).refine(
      (val) => Number(val) > 0,
      { message: "Valid mandap length is required" }
    ),
    width: z.union([z.string(), z.number()]).refine(
      (val) => Number(val) > 0,
      { message: "Valid mandap width is required" }
    ),
    height: z.union([z.string(), z.number()]).refine(
      (val) => Number(val) > 0,
      { message: "Valid mandap height is required" }
    ),
    expectedPersons: z.union([z.string(), z.number()]).optional().default(""),
    startDate: requiredText("Start Date", 50),
    endDate: requiredText("End Date", 50),

    // C. Road Occupation and Fire Safety
    onRoad: z.enum(["YES", "NO", "1", "2"], {
      error: "Please select whether the mandap is on the road",
    }),
    roadOccupiedPercentage: z
      .union([z.string(), z.number()])
      .optional()
      .default(""),
    roadDigging: z.enum(["YES", "NO", "1", "2"], {
      error: "Please select whether road digging is required",
    }),
    roadDiggingArea: z.union([z.string(), z.number()]).optional().default(""),
    flammableMaterials: z.enum(["YES", "NO", "1", "2"], {
      error: "Please select flammable material details",
    }),
    fireNoc: z.enum(
      ["ATTACHED", "NOT_AVAILABLE", "NOT_APPLICABLE", "1", "2", "3"],
      {
        error: "Please select Fire NOC status",
      }
    ),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (
      ["AADHAAR", "1"].includes(data.identificationType) &&
      !/^\d{12}$/.test(data.applicantId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["applicantId"],
        message: "Aadhaar must contain exactly 12 digits",
      });
    }

    if (["OTHER", "5"].includes(data.purpose) && !data.otherPurpose.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["otherPurpose"],
        message: "Please specify other purpose",
      });
    }

    if (
      String(data.expectedPersons ?? "").trim() !== "" &&
      Number(data.expectedPersons) < 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expectedPersons"],
        message: "Expected persons cannot be negative",
      });
    }

    if (data.startDate && data.endDate && data.startDate > data.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Start date cannot be greater than end date",
      });
    }

    if (["YES", "1"].includes(data.onRoad)) {
      const pct = Number(data.roadOccupiedPercentage);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        ctx.addIssue({
          code: "custom",
          path: ["roadOccupiedPercentage"],
          message: "Enter valid road width occupied percentage (1-100)",
        });
      }
    }

    if (["YES", "1"].includes(data.roadDigging)) {
      const area = Number(data.roadDiggingArea);
      if (!Number.isFinite(area) || area <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["roadDiggingArea"],
          message: "Valid road digging area is required",
        });
      }
    }
  });

module.exports = {
  frmMandapStallPermissionSchema,
};
