const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const validDate = (val) => {
  if (!val) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(val))) return false;
  const d = new Date(val);
  return !Number.isNaN(d.getTime());
};

const frmMovieShootingPermissionSchema = z
  .object({
    ulbId: z.coerce.number().int().positive().optional(),
    corpId: z.coerce.number().int().nonnegative().optional(),
    serviceId: z.coerce.number().int().positive().optional(),
    userId: z.union([z.string(), z.number()]).optional(),

    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    idType: z.union([z.string(), z.number()]).optional(),
    aadhaarOrMahaSarathi: requiredText("Aadhaar / MahaSarathi ID", 100),
    aadhaarOrMahaSarathiMr: optionalText,
    gender: z.enum(["MALE", "FEMALE", "OTHER", "Male", "Female", "Other", "M", "F", "O", "1", "2", "3"], {
      error: "Please select Gender",
    }),
    applicantName: requiredText("Producer / Applicant Name", 200),
    applicantNameMr: optionalText,
    mobileNumber: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
    mobileNumberMr: optionalText,
    email: z
      .union([
        z.literal(""),
        z.string().trim().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    emailMr: optionalText,

    productionHouseName: optionalText,
    productionHouseNameMr: optionalText,
    institutionAddress: optionalText,
    institutionAddressMr: optionalText,

    nocFromDate: requiredText("NOC From Date", 50),
    nocToDate: requiredText("NOC To Date", 50),
    shootingTimeFrom: requiredText("Shooting Start Time", 50),
    shootingTimeFromMr: optionalText,
    shootingTimeTo: requiredText("Shooting End Time", 50),
    shootingTimeToMr: optionalText,
    movieLanguage: requiredText("Language of Movie", 200),
    movieLanguageMr: optionalText,
    shootingLocation: requiredText("Shooting Location", 5000),
    shootingLocationMr: optionalText,

    declarationAccepted: z.union([z.boolean(), z.string()]).optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const fromValid = validDate(data.nocFromDate);
    const toValid = validDate(data.nocToDate);

    if (!fromValid) {
      ctx.addIssue({
        code: "custom",
        path: ["nocFromDate"],
        message: "Invalid NOC From Date. Use YYYY-MM-DD",
      });
    }

    if (!toValid) {
      ctx.addIssue({
        code: "custom",
        path: ["nocToDate"],
        message: "Invalid NOC To Date. Use YYYY-MM-DD",
      });
    }

    if (fromValid && toValid && data.nocFromDate > data.nocToDate) {
      ctx.addIssue({
        code: "custom",
        path: ["nocToDate"],
        message: "NOC To Date cannot be before NOC From Date",
      });
    }
  });

module.exports = {
  frmMovieShootingPermissionSchema,
};
