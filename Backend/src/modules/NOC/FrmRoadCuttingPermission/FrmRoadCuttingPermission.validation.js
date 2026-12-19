const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const NATURE_VALUES = [
  "OFC Cable",
  "Cable",
  "Gas Pipeline",
  "Electrical Line",
  "Sewerage Line",
  "Water Supply Pipeline",
  "Other Similar Works",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
];

const frmRoadCuttingPermissionSchema = z
  .object({
    // Application / Backend Details
    ulbId: z.coerce.number().int().positive().optional(),
    corpId: z.coerce.number().int().nonnegative().optional(),
    serviceId: z.coerce.number().int().positive().optional(),
    userId: z.string().optional(),
    // Application Details
    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. Applicant Details
    aadhaarNumber: z
      .string()
      .regex(/^\d{12}$/, "Aadhaar must contain exactly 12 digits"),
    aadhaarNumberMr: optionalText,
    gender: z.enum(["MALE", "FEMALE", "OTHER", "M", "F", "O", "1", "2", "3"], {
      error: "Please select Gender",
    }),
    applicantName: requiredText("Applicant Name", 200),
    applicantNameMr: optionalText,
    applicantMobile: z
      .string()
      .regex(
        /^\d{10}$/,
        "Applicant mobile number must contain exactly 10 digits",
      ),
    applicantMobileMr: optionalText,

    // B. Company / Organization Details
    companyName: requiredText("Company / Organization Name", 200),
    companyNameMr: optionalText,
    companyContact: z
      .string()
      .regex(
        /^\d{10}$/,
        "Company contact number must contain exactly 10 digits",
      ),
    companyContactMr: optionalText,
    companyEmail: z
      .string()
      .trim()
      .email("Please enter a valid Company Email ID"),
    companyEmailMr: optionalText,

    // C. Excavation Details
    excavationNature: z.union([
      z.array(z.string()).min(1, "Please select Nature of Excavation"),
      z.enum(NATURE_VALUES),
    ]),
    otherExcavationNature: optionalText,
    otherExcavationNatureMr: optionalText,
    excavationSite: requiredText("Excavation Site Location"),
    excavationSiteMr: optionalText,
    originPoint: requiredText("Excavation Origin Point", 500),
    originPointMr: optionalText,
    destinationPoint: requiredText("Excavation Destination Point", 500),
    destinationPointMr: optionalText,
    excavationLength: z
      .union([z.string(), z.number()])
      .refine((val) => Number(val) > 0, {
        message: "Valid excavation length is required",
      }),
    excavationLengthMr: optionalText,
    excavationWidth: z
      .union([z.string(), z.number()])
      .refine((val) => Number(val) > 0, {
        message: "Valid excavation width is required",
      }),
    excavationWidthMr: optionalText,
    excavationDepth: z
      .union([z.string(), z.number()])
      .refine((val) => Number(val) > 0, {
        message: "Valid excavation depth is required",
      }),
    excavationDepthMr: optionalText,
    excavationMethod: z.enum(
      ["HDD", "Open Trenching", "Pits", "Duct", "1", "2", "3", "4"],
      {
        error: "Please select Excavation Method",
      },
    ),

    // D. Site Supervisor / Engineer Details
    supervisorName: requiredText("Site Supervisor / Engineer Name", 200),
    supervisorNameMr: optionalText,
    supervisorContact: z
      .string()
      .regex(
        /^\d{10}$/,
        "Supervisor contact number must contain exactly 10 digits",
      ),
    supervisorContactMr: optionalText,

    // E. Payment and Road Reinstatement
    paymentMode: z.enum(["DD", "RTGS", "1", "2"], {
      error: "Please select Payment Mode",
    }),
    reinstatementAgency: z.enum(
      ["APPLICANT_AGENCY", "MUNICIPAL_ULB", "1", "2"],
      {
        error: "Please select Road Reinstatement Agency",
      },
    ),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const firstNature = Array.isArray(data.excavationNature)
      ? data.excavationNature[0]
      : data.excavationNature;

    if (
      ["Other Similar Works", "7"].includes(String(firstNature || "").trim()) &&
      !String(data.otherExcavationNature || "").trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherExcavationNature"],
        message: "Please specify other excavation work",
      });
    }
  });

module.exports = {
  frmRoadCuttingPermissionSchema,
};
