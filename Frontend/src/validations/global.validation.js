import { z } from "zod";
import Swal from "sweetalert2";

/* ============================================================================
 * GLOBAL REGEX PATTERNS & SHARED PRIMITIVE RULES
 * ============================================================================ */

export const REGEX = {
  mobile: /^\d{10}$/,
  strictMobile: /^[6-9]\d{9}$/,
  aadhaar: /^\d{12}$/,
  digitsOnly: /^\d+$/,
  asciiAlphanumericId: /^[A-Za-z0-9/_-]+$/,
  email: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  pincode: /^\d{6}$/,
  positiveDecimal: /^\d+(\.\d+)?$/,
  hasDigit: /[0-9०-९]/,
  hasLetter: /\p{L}/u,
};

export const NUMERIC_INT_FIELD_NAMES = new Set([
  "mobile",
  "mobileNumber",
  "ownerMobile",
  "applicantMobile",
  "companyContact",
  "supervisorContact",
  "propertyOwnerContact",
  "previousOwnerMobile",
  "declarationMobile",
  "aadhaarMobile",
  "aadhaarLinkedMobile",
  "aadhaarNumber",
  "ownerAadhaar",
  "applicantAadhaar",
  "otp",
  "ownerOtp",
  "previousOwnerOtp",
  "applicantOtp",
  "partnerOtp",
  "pinCode",
  "age",
  "declarantAge",
  "expectedPersons",
  "totalTrees",
  "treesToCut",
  "numberOfPartners",
  "updatedPartnerCount",
  "numberOfSubdivisions",
]);

export const DECIMAL_FIELD_NAMES = new Set([
  "propertyArea",
  "grossPlotArea",
  "netPlotArea",
  "builtUpArea",
  "pLineArea",
  "previousArea",
  "revisedArea",
  "carpetArea",
  "roadOccupiedPercentage",
  "roadDiggingArea",
  "storageQuantity",
  "excavationLength",
  "excavationWidth",
  "excavationDepth",
  "connectionDiameter",
  "length",
  "width",
  "height",
  "tapSize",
]);

export const SIGNED_DECIMAL_FIELD_NAMES = new Set([
  "latitude",
  "longitude",
]);

export const CHAR_ONLY_FIELD_NAMES = new Set([
  "name",
  "applicantName",
  "applicantFullName",
  "ownerName",
  "ownerFullName",
  "existingOwnerName",
  "oldLicenseHolderName",
  "propertyOwnerName",
  "supervisorName",
  "declarationRepName",
  "declarationApplicantName",
  "declarationFullName",
  "declarationPropertyOwnerName",
  "declarantName",
  "partnerName",
  "movieLanguage",
  "place",
  "scrutinizedBy",
]);

const resolveBaseInputRule = (baseName = "") => {
  if (NUMERIC_INT_FIELD_NAMES.has(baseName)) return "digits";
  if (DECIMAL_FIELD_NAMES.has(baseName) || baseName.startsWith("subdivisionArea_")) {
    return "decimal";
  }
  if (SIGNED_DECIMAL_FIELD_NAMES.has(baseName)) return "signedDecimal";
  if (CHAR_ONLY_FIELD_NAMES.has(baseName) || baseName.startsWith("partnerName_")) {
    return "letters";
  }
  return "mixed";
};

/**
 * Resolves the typing restriction mode ("digits" | "decimal" | "signedDecimal" |
 * "letters" | "marathiLetters" | "mixed") for any field name.
 * Mixed ID fields (MahaSarathi, property/tax/water/license/survey IDs) stay "mixed".
 */
export const getFieldInputRule = (fieldName = "", explicitRule) => {
  if (explicitRule) return explicitRule;
  const name = String(fieldName || "");
  if (name.endsWith("Mr") && name.length > 2) {
    const baseRule = resolveBaseInputRule(name.slice(0, -2));
    return baseRule === "letters" ? "marathiLetters" : baseRule;
  }
  return resolveBaseInputRule(name);
};

const keepSingleDecimal = (raw) => {
  const dotIdx = raw.indexOf(".");
  if (dotIdx === -1) return raw;
  return raw.slice(0, dotIdx + 1) + raw.slice(dotIdx + 1).replace(/\./g, "");
};

/**
 * Sanitizes typed or pasted input so number-only fields reject letters,
 * char-only fields reject numbers, and mixed fields pass through untouched.
 */
export const sanitizeFieldInput = (fieldName, value, explicitRule) => {
  const str = String(value ?? "");
  const rule = getFieldInputRule(fieldName, explicitRule);

  if (rule === "digits") {
    return str.replace(/\D/g, "");
  }
  if (rule === "decimal") {
    return keepSingleDecimal(str.replace(/[^0-9.]/g, ""));
  }
  if (rule === "signedDecimal") {
    const hasLeadingMinus = str.startsWith("-");
    const cleaned = keepSingleDecimal(str.replace(/[^0-9.]/g, ""));
    return hasLeadingMinus ? `-${cleaned}` : cleaned;
  }
  if (rule === "letters") {
    return str.replace(/[^A-Za-z\s.'-]/g, "");
  }
  if (rule === "marathiLetters") {
    return str.replace(/[0-9०-९]/g, "");
  }
  return str;
};

/**
 * Prevents disallowed keystrokes at keydown time (including "e", "E", "+", "-" on
 * HTML number inputs) without interfering with navigation or copy/paste shortcuts.
 */
export const blockDisallowedKeyDown = (event, fieldName, explicitRule) => {
  if (!event || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  if (!key || key.length !== 1) return;

  const rule = getFieldInputRule(fieldName, explicitRule);
  if (rule === "mixed") return;

  if (rule === "digits") {
    if (!/^\d$/.test(key)) event.preventDefault();
    return;
  }

  if (rule === "decimal") {
    const current = String(event.currentTarget?.value ?? "");
    if (/^\d$/.test(key)) return;
    if (key === "." && !current.includes(".")) return;
    event.preventDefault();
    return;
  }

  if (rule === "signedDecimal") {
    const current = String(event.currentTarget?.value ?? "");
    const selStart = event.currentTarget?.selectionStart ?? 0;
    if (/^\d$/.test(key)) return;
    if (key === "." && !current.includes(".")) return;
    if (key === "-" && selStart === 0 && !current.includes("-")) return;
    event.preventDefault();
    return;
  }

  if (rule === "letters") {
    if (/[^A-Za-z\s.'-]/.test(key)) event.preventDefault();
    return;
  }

  if (rule === "marathiLetters") {
    if (REGEX.hasDigit.test(key)) event.preventDefault();
  }
};

export const getFieldHtmlInputMode = (fieldName, explicitRule) => {
  const rule = getFieldInputRule(fieldName, explicitRule);
  if (rule === "digits") return "numeric";
  if (rule === "decimal" || rule === "signedDecimal") return "decimal";
  return undefined;
};

/**
 * Returns true when text contains numbers, mixed alphanumeric codes (e.g. PAN, IDs),
 * emails, or URLs that must never be transliterated to Marathi.
 */
export const isNonTranslatableText = (text = "") => {
  const trimmed = String(text || "").trim();
  if (!trimmed) return false;
  if (trimmed.includes("@") || /^(https?:\/\/|www\.)/i.test(trimmed)) return true;
  if (/\d/.test(trimmed)) return true;
  if (/[A-Za-z]\d|\d[A-Za-z]/.test(trimmed)) return true;
  return false;
};

/**
 * Transliterates plain English text to Marathi via Google Input Tools,
 * returning numbers, alphanumeric mixes, PANs, mobile numbers, emails,
 * and URLs unchanged in English instead of translating them.
 */
export const transliterateToMarathi = async (text) => {
  const trimmed = String(text || "").trim();
  if (!trimmed) return "";
  if (isNonTranslatableText(trimmed)) return String(text ?? "");

  try {
    const url =
      "https://inputtools.google.com/request?" +
      new URLSearchParams({
        text: trimmed,
        itc: "mr-t-i0-und",
        num: "1",
        cp: "0",
        cs: "1",
        ie: "utf-8",
        oe: "utf-8",
        app: "demopage",
      });

    const res = await fetch(url);
    const data = await res.json();

    if (data[0] === "SUCCESS") {
      return data[1][0][1][0];
    }
  } catch (err) {
    console.error("Transliteration failed:", err);
  }
  return null;
};

const toCleanString = (val) => {
  if (val === undefined || val === null) return "";
  return String(val).trim();
};

const stringPreprocess = (schema) =>
  z.preprocess((val) => (val === undefined || val === null ? "" : String(val)), schema);

export const validationRules = {
  requiredText: (message) =>
    stringPreprocess(
      z.string().refine((val) => val.trim().length > 0, { message })
    ),

  alphaName: ({
    required = true,
    requiredMessage = "This field is required.",
    invalidMessage = "Numbers are not allowed. Please enter letters only.",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (REGEX.hasDigit.test(trimmed) || !REGEX.hasLetter.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  optionalText: () =>
    stringPreprocess(z.string().optional().default("")),

  mobile: ({
    required = true,
    strict = false,
    requiredMessage = "Please enter Mobile Number.",
    invalidMessage = "Please enter valid 10 digit Mobile Number.",
  } = {}) => {
    const pattern = strict ? REGEX.strictMobile : REGEX.mobile;
    return stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!pattern.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    );
  },

  aadhaar: ({
    required = true,
    requiredMessage = "Please enter Aadhaar Number.",
    invalidMessage = "Please enter valid 12 digit Aadhaar Number.",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!REGEX.aadhaar.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  aadhaarOrMahaSarathi: ({
    required = true,
    requiredMessage = "Please enter Aadhaar Number / MahaSarathi ID.",
    invalidMessage = "Please enter valid 12 digit Aadhaar Number.",
    invalidAlphanumericMessage = "Please enter valid alphanumeric ID (English letters and numbers only).",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (REGEX.digitsOnly.test(trimmed)) {
          if (trimmed.length !== 12) {
            ctx.addIssue({ code: "custom", message: invalidMessage });
          }
          return;
        }
        if (!REGEX.asciiAlphanumericId.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidAlphanumericMessage });
        }
      })
    ),

  pan: ({
    required = false,
    requiredMessage = "Please enter PAN Number.",
    invalidMessage = "Please enter valid PAN Number (e.g. ABCDE1234F).",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim().toUpperCase();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!REGEX.pan.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  email: ({
    required = false,
    requiredMessage = "Please enter Email ID.",
    invalidMessage = "Please enter a valid Email ID.",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!REGEX.email.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  otp: ({
    min = 4,
    max = 6,
    required = true,
    requiredMessage = "Please enter OTP.",
    invalidMessage,
  } = {}) => {
    const pattern = new RegExp(`^\\d{${min},${max}}$`);
    const fallbackMsg =
      min === max
        ? `Please enter a valid ${min}-digit OTP.`
        : `Please enter valid OTP (${min} to ${max} digits).`;

    return stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!pattern.test(trimmed)) {
          ctx.addIssue({ code: "custom", message: invalidMessage || fallbackMsg });
        }
      })
    );
  },

  positiveNumber: ({
    required = true,
    requiredMessage = "This field is required.",
    invalidMessage = "Value must be greater than zero.",
  } = {}) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        const num = Number(trimmed);
        if (!REGEX.positiveDecimal.test(trimmed) || !Number.isFinite(num) || num <= 0) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  integerMin: (
    min,
    {
      required = true,
      requiredMessage = "Please enter a valid number.",
      invalidMessage = `Value must be ${min} or above.`,
    } = {}
  ) =>
    stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          if (required) {
            ctx.addIssue({ code: "custom", message: requiredMessage });
          }
          return;
        }
        if (!REGEX.digitsOnly.test(trimmed) || Number(trimmed) < min) {
          ctx.addIssue({ code: "custom", message: invalidMessage });
        }
      })
    ),

  acceptedCheckbox: (message = "Please accept the declaration and undertaking.") =>
    z.preprocess((v) => Boolean(v), z.boolean()).refine((v) => v === true, { message }),

  selectOption: (label = "an option") =>
    stringPreprocess(
      z.string().refine(
        (val) => {
          const t = val.trim();
          return t !== "" && t !== "0" && t !== "-1";
        },
        { message: `Please select ${label}` }
      )
    ),
};

export const commonValidationSchema = {
  mobile: validationRules.mobile(),
  pincode: stringPreprocess(
    z
      .string()
      .refine((v) => v.trim().length > 0, "Pincode is required")
      .refine((v) => REGEX.pincode.test(v.trim()), "Invalid Pincode")
  ),
  name: validationRules.requiredText("Name is required"),
  address: validationRules.requiredText("Address is required"),
  selectOption: validationRules.selectOption,
};

/* ============================================================================
 * FORMIK + ZOD ADAPTER & GLOBAL ERROR HELPERS
 * ============================================================================ */

const setNestedError = (target, path, message) => {
  if (!path || path.length === 0) {
    if (!target._form) target._form = message;
    return;
  }

  let cursor = target;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (!cursor[key] || typeof cursor[key] !== "object") {
      cursor[key] = typeof path[i + 1] === "number" ? [] : {};
    }
    cursor = cursor[key];
  }

  const leafKey = path[path.length - 1];
  if (!cursor[leafKey]) {
    cursor[leafKey] = message;
  }
};

/**
 * Converts a Zod schema (or factory function `(values) => zodSchema`) into a
 * Formik `validate` function.
 */
export const zodToFormikValidate = (schemaOrFactory) => (values) => {
  const schema =
    typeof schemaOrFactory === "function"
      ? schemaOrFactory(values)
      : schemaOrFactory;

  const result = schema.safeParse(values);
  if (result.success) return {};

  const errors = {};
  for (const issue of result.error.issues) {
    setNestedError(errors, issue.path, issue.message);
  }
  return errors;
};

/**
 * Validates values synchronously against a Zod schema and returns
 * `{ isValid, errors, firstField, firstMessage }`.
 */
export const validateSchema = (schema, values) => {
  const errors = zodToFormikValidate(schema)(values);
  const firstEntry = getFirstErrorEntry(errors);
  return {
    isValid: !firstEntry,
    errors,
    firstField: firstEntry ? firstEntry[0] : null,
    firstMessage: firstEntry ? firstEntry[1] : null,
  };
};

export const getFirstErrorEntry = (errors, prefix = "") => {
  if (!errors || typeof errors !== "object") return null;

  for (const [key, val] of Object.entries(errors)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof val === "string" && val.trim()) {
      return [fullKey, val];
    }
    if (val && typeof val === "object") {
      const nested = getFirstErrorEntry(val, fullKey);
      if (nested) return nested;
    }
  }
  return null;
};

export const scrollToField = (fieldName) => {
  if (typeof document === "undefined" || !fieldName) return;

  const safeName =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(fieldName)
      : fieldName;

  const target =
    document.querySelector(`[data-field="${safeName}"]`) ||
    document.querySelector(`[name="${safeName}"]`) ||
    document.getElementById(fieldName);

  if (!target) return;

  target.scrollIntoView({ behavior: "smooth", block: "center" });

  const focusable = target.matches("input, select, textarea, button")
    ? target
    : target.querySelector("input, select, textarea, button");

  if (focusable && typeof focusable.focus === "function" && !focusable.disabled) {
    setTimeout(() => {
      try {
        focusable.focus({ preventScroll: true });
      } catch {
        focusable.focus();
      }
    }, 180);
  }
};

export const showValidationErrorAlert = async (message, fieldName) => {
  scrollToField(fieldName);
  await Swal.fire({
    icon: "warning",
    title: "Validation Error",
    text: message,
    confirmButtonColor: "#0E6E8C",
    confirmButtonText: "OK",
  });
};

const addDateRangeIssue = (fromVal, toVal, ctx, path, message) => {
  const from = toCleanString(fromVal);
  const to = toCleanString(toVal);
  if (from && to && to < from) {
    ctx.addIssue({ code: "custom", path: [path], message });
  }
};

/* ============================================================================
 * 1. LOGIN & AUTHENTICATION SCHEMAS (5 FORMS)
 * ============================================================================ */

export const userIdLoginValidationSchema = (captchaValue) =>
  z.object({
    mobile: validationRules.mobile({
      requiredMessage: "Please enter mobile number",
      invalidMessage: "Please enter valid 10 digit mobile number",
    }),
    in_password: validationRules.requiredText("Please enter password"),
    captcha: stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          ctx.addIssue({ code: "custom", message: "Please enter CAPTCHA" });
          return;
        }
        if (captchaValue && trimmed !== captchaValue) {
          ctx.addIssue({ code: "custom", message: "Invalid CAPTCHA" });
        }
      })
    ),
  });

export const otpLoginMobileValidationSchema = z.object({
  mobile: validationRules.mobile({
    requiredMessage: "Please enter mobile number",
    invalidMessage: "Please enter a valid 10 digit mobile number",
  }),
});

export const otpLoginVerifyValidationSchema = z.object({
  mobile: validationRules.mobile({
    requiredMessage: "Please enter mobile number",
    invalidMessage: "Please enter a valid 10 digit mobile number",
  }),
  otp: validationRules.otp({
    min: 4,
    max: 4,
    requiredMessage: "Please enter complete OTP",
    invalidMessage: "Please enter complete OTP",
  }),
});

export const registrationValidationSchema = z
  .object({
    name: validationRules.alphaName({
      requiredMessage: "Please enter name",
      invalidMessage: "Numbers are not allowed in Name.",
    }),
    email: validationRules.email({
      required: true,
      requiredMessage: "Please enter email",
      invalidMessage: "Please enter valid email",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter mobile number",
      invalidMessage: "Please enter valid 10 digit mobile number",
    }),
    dob: z.any().superRefine((val, ctx) => {
      if (!val) {
        ctx.addIssue({ code: "custom", message: "Please select date of birth" });
        return;
      }
      const date = val instanceof Date ? val : new Date(val);
      if (isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: "Please select valid date of birth" });
        return;
      }
      if (date > new Date()) {
        ctx.addIssue({
          code: "custom",
          message: "Date of birth cannot be greater than today's date",
        });
      }
    }),
    password: validationRules.requiredText("Please enter password"),
    confirmPassword: validationRules.requiredText("Please enter confirm password"),
  })
  .superRefine((values, ctx) => {
    if (
      toCleanString(values.password) &&
      toCleanString(values.confirmPassword) &&
      values.password !== values.confirmPassword
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Password and confirm password do not match",
      });
    }
  });

export const forgotPasswordMobileValidationSchema = z.object({
  mobile: validationRules.mobile({
    requiredMessage: "Please enter mobile number",
    invalidMessage: "Please enter a valid 10 digit mobile number",
  }),
});

export const forgotPasswordOtpValidationSchema = z.object({
  otp: validationRules.otp({
    min: 4,
    max: 4,
    requiredMessage: "Please enter complete OTP",
    invalidMessage: "Please enter complete OTP",
  }),
});

export const forgotPasswordResetValidationSchema = z
  .object({
    password: validationRules.requiredText("Please enter password"),
    confirmPassword: validationRules.requiredText("Please enter confirm password"),
  })
  .superRefine((values, ctx) => {
    if (
      toCleanString(values.password) &&
      toCleanString(values.confirmPassword) &&
      values.password !== values.confirmPassword
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Confirm password doesn't match",
      });
    }
  });

export const employeeLoginValidationSchema = (captchaValue) =>
  z.object({
    loginId: validationRules.requiredText("Please enter User ID"),
    loginSecret: validationRules.requiredText("Please enter Password"),
    securityCode: stringPreprocess(
      z.string().superRefine((val, ctx) => {
        const trimmed = val.trim();
        if (!trimmed) {
          ctx.addIssue({ code: "custom", message: "Please enter Captcha" });
          return;
        }
        if (captchaValue && trimmed !== captchaValue) {
          ctx.addIssue({ code: "custom", message: "Invalid Captcha" });
        }
      })
    ),
  });

/* ============================================================================
 * 2. NOC DEPARTMENT SCHEMAS (5 FORMS)
 * ============================================================================ */

export const mandapStallValidationSchema = z
  .object({
    identificationType: validationRules.requiredText("Please select Identification Type."),
    applicantId: validationRules.requiredText("Please enter Aadhaar Number / MahaSarathi ID."),
    gender: validationRules.requiredText("Please select Gender."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Applicant Full Name.",
      invalidMessage: "Numbers are not allowed in Applicant Full Name.",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    mandapAddress: validationRules.requiredText("Please enter Mandap / Stall Address."),
    googleMapsLink: validationRules.requiredText("Please enter Google Maps Location Link."),
    purpose: validationRules.requiredText("Please select Purpose."),
    otherPurpose: validationRules.optionalText(),
    length: validationRules.positiveNumber({
      requiredMessage: "Please enter Length.",
      invalidMessage: "Mandap / Stall dimensions must be greater than zero.",
    }),
    width: validationRules.positiveNumber({
      requiredMessage: "Please enter Width.",
      invalidMessage: "Mandap / Stall dimensions must be greater than zero.",
    }),
    height: validationRules.positiveNumber({
      requiredMessage: "Please enter Height.",
      invalidMessage: "Mandap / Stall dimensions must be greater than zero.",
    }),
    startDate: validationRules.requiredText("Please select Start Date."),
    endDate: validationRules.requiredText("Please select End Date."),
    onRoad: validationRules.requiredText("Please select whether Mandap / Stall is on Road."),
    roadOccupiedPercentage: validationRules.optionalText(),
    roadDigging: validationRules.requiredText("Please select whether Road Digging is Required."),
    roadDiggingArea: validationRules.optionalText(),
    flammableMaterials: validationRules.requiredText(
      "Please select whether Flammable Materials / Explosives will be stored."
    ),
    fireNoc: validationRules.requiredText("Please select Fire NOC status."),
    declarationAccepted: validationRules.acceptedCheckbox("Please accept the undertaking."),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (
      values.identificationType === "AADHAAR" &&
      toCleanString(values.applicantId) &&
      !REGEX.aadhaar.test(toCleanString(values.applicantId))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["applicantId"],
        message: "Please enter valid 12 digit Aadhaar Number.",
      });
    }

    if (values.purpose === "OTHER" && !toCleanString(values.otherPurpose)) {
      ctx.addIssue({
        code: "custom",
        path: ["otherPurpose"],
        message: "Please enter Other Purpose.",
      });
    }

    if (values.onRoad === "YES") {
      const pct = toCleanString(values.roadOccupiedPercentage);
      if (!pct) {
        ctx.addIssue({
          code: "custom",
          path: ["roadOccupiedPercentage"],
          message: "Please enter Road Width Occupied Percentage.",
        });
      } else if (Number(pct) <= 0 || Number(pct) > 100 || !Number.isFinite(Number(pct))) {
        ctx.addIssue({
          code: "custom",
          path: ["roadOccupiedPercentage"],
          message: "Road occupation percentage must be between 1 and 100.",
        });
      }
    }

    if (values.roadDigging === "YES") {
      const area = toCleanString(values.roadDiggingArea);
      if (!area) {
        ctx.addIssue({
          code: "custom",
          path: ["roadDiggingArea"],
          message: "Please enter Road Digging Area.",
        });
      } else if (Number(area) <= 0 || !Number.isFinite(Number(area))) {
        ctx.addIssue({
          code: "custom",
          path: ["roadDiggingArea"],
          message: "Road Digging Area must be greater than zero.",
        });
      }
    }

    addDateRangeIssue(
      values.startDate,
      values.endDate,
      ctx,
      "endDate",
      "End Date cannot be earlier than Start Date."
    );
  });

export const movieShootingValidationSchema = z
  .object({
    aadhaarOrMahaSarathi: validationRules.aadhaarOrMahaSarathi({
      requiredMessage: "Please enter Aadhaar Number / MahaSarathi ID.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Producer / Applicant Name.",
      invalidMessage: "Numbers are not allowed in Producer / Applicant Name.",
    }),
    mobileNumber: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    nocFromDate: validationRules.requiredText("Please select NOC From Date."),
    nocToDate: validationRules.requiredText("Please select NOC To Date."),
    shootingTimeFrom: validationRules.requiredText("Please select Shooting Time From."),
    shootingTimeTo: validationRules.requiredText("Please select Shooting Time To."),
    movieLanguage: validationRules.alphaName({
      requiredMessage: "Please enter Language of Movie.",
      invalidMessage: "Numbers are not allowed in Language of Movie.",
    }),
    shootingLocation: validationRules.requiredText("Please enter Shooting Location."),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    addDateRangeIssue(
      values.nocFromDate,
      values.nocToDate,
      ctx,
      "nocToDate",
      "NOC To Date cannot be before NOC From Date."
    );
  });

export const roadCuttingValidationSchema = z
  .object({
    ulbName: validationRules.requiredText("Please enter ULB Name."),
    aadhaarNumber: validationRules.aadhaar({
      requiredMessage: "Please enter Applicant Aadhaar Number.",
    }),
    gender: validationRules.requiredText("Please select Applicant Gender."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Applicant Full Name.",
      invalidMessage: "Numbers are not allowed in Applicant Full Name.",
    }),
    applicantMobile: validationRules.mobile({
      requiredMessage: "Please enter Applicant Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Applicant Mobile Number.",
    }),
    companyName: validationRules.requiredText("Please enter Company / Organization Name."),
    companyContact: validationRules.mobile({
      requiredMessage: "Please enter Company / Organization Contact Number.",
      invalidMessage: "Please enter valid 10 digit Company Contact Number.",
    }),
    companyEmail: validationRules.email({
      required: true,
      requiredMessage: "Please enter Company / Organization Email ID.",
      invalidMessage: "Please enter a valid Company / Organization Email ID.",
    }),
    excavationNature: z
      .array(z.string())
      .min(1, "Please select at least one Nature of Excavation."),
    otherExcavationNature: validationRules.optionalText(),
    excavationSite: validationRules.requiredText("Please enter Excavation Site."),
    originPoint: validationRules.requiredText("Please enter Exact Origin Point."),
    destinationPoint: validationRules.requiredText("Please enter Exact Destination Point."),
    excavationLength: validationRules.positiveNumber({
      requiredMessage: "Please enter Excavation Length.",
      invalidMessage: "Please enter a valid Excavation Length.",
    }),
    excavationWidth: validationRules.positiveNumber({
      requiredMessage: "Please enter Excavation Width.",
      invalidMessage: "Please enter a valid Excavation Width.",
    }),
    excavationDepth: validationRules.positiveNumber({
      requiredMessage: "Please enter Excavation Depth.",
      invalidMessage: "Please enter a valid Excavation Depth.",
    }),
    excavationMethod: validationRules.requiredText("Please select Excavation Method."),
    supervisorName: validationRules.alphaName({
      requiredMessage: "Please enter Site Supervisor / Engineer Name.",
      invalidMessage: "Numbers are not allowed in Site Supervisor / Engineer Name.",
    }),
    supervisorContact: validationRules.mobile({
      requiredMessage: "Please enter Supervisor Contact Number.",
      invalidMessage: "Please enter valid 10 digit Supervisor Contact Number.",
    }),
    paymentMode: validationRules.requiredText("Please select Payment Mode."),
    reinstatementAgency: validationRules.requiredText("Please select Road Reinstatement Agency."),
    workStartDate: validationRules.requiredText("Please select Work Start Date."),
    workEndDate: validationRules.requiredText("Please select Work End Date."),
    applicantAcceptance: validationRules.acceptedCheckbox(
      "Please accept the Self-Declaration and Undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (
      Array.isArray(values.excavationNature) &&
      values.excavationNature.includes("Other Similar Works") &&
      !toCleanString(values.otherExcavationNature)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherExcavationNature"],
        message: "Please specify Other Excavation Work.",
      });
    }

    addDateRangeIssue(
      values.workStartDate,
      values.workEndDate,
      ctx,
      "workEndDate",
      "Work End Date must be after or equal to Work Start Date."
    );
  });

export const storageLicenseValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Aadhaar Number / MahaSarathi ID of Business Owner.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Name of Applicant / Authorized Person.",
      invalidMessage: "Numbers are not allowed in Applicant Name.",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Mobile Number.",
    }),
    storageItemType: validationRules.requiredText("Please select Storage Item Type."),
    storageItemOtherType: validationRules.optionalText(),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration / undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (
      values.storageItemType === "Other" &&
      !toCleanString(values.storageItemOtherType)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["storageItemOtherType"],
        message: "Please specify the Other Storage Item Type.",
      });
    }
  });

export const treeFellingValidationSchema = z
  .object({
    applicantAadhaar: validationRules.aadhaar({
      requiredMessage:
        "Please enter Applicant / Authorized Person's Aadhaar No. / MahaSarathi ID.",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    treeLocation: validationRules.requiredText("Please enter Location of trees to be cut."),
    treeType: validationRules.requiredText("Please enter Type of trees to be cut."),
    totalTrees: validationRules.integerMin(1, {
      requiredMessage: "Please enter Total number of trees on the property.",
      invalidMessage: "Please enter a valid Total number of trees.",
    }),
    treesToCut: validationRules.integerMin(1, {
      requiredMessage: "Please enter Number of trees to be cut / pruned.",
      invalidMessage: "Please enter a valid number of trees to be cut / pruned.",
    }),
    gpsPhotos: z
      .array(z.any())
      .min(1, "Please upload GPS-tagged photographs of trees."),
    reasonForCutting: validationRules.requiredText("Please enter Reason for felling / pruning."),
    termsAccepted: validationRules.acceptedCheckbox(
      "Please read and accept the terms, declaration and undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    const treeCount = parseInt(values.treesToCut, 10);
    if (!isNaN(treeCount) && treeCount >= 1) {
      for (let i = 1; i <= Math.min(treeCount, 50); i++) {
        if (!toCleanString(values[`treeName_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`treeName_${i}`],
            message: `Please enter Name of Tree ${i} to be cut / pruned.`,
          });
        }
      }
    }
  });

/* ============================================================================
 * 3. PROPERTY DEPARTMENT SCHEMAS (6 FORMS)
 * ============================================================================ */

export const newPropertyTaxAssessmentValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Owner Aadhaar Number.",
    }),
    gender: validationRules.requiredText("Please select Owner Gender."),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Full Name.",
      invalidMessage: "Numbers are not allowed in Owner Full Name.",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Owner Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    assessmentType: validationRules.requiredText("Please select Assessment Type."),
    propertyAddress: validationRules.requiredText("Please enter Property Address."),
    latitude: validationRules.requiredText("Please enter Property Latitude."),
    longitude: validationRules.requiredText("Please enter Property Longitude."),
    propertyArea: validationRules.positiveNumber({
      requiredMessage: "Please enter Property Area.",
      invalidMessage: "Please enter a valid Property Area.",
    }),
    propertyUsage: validationRules.requiredText("Please enter Use of Property."),
    ocOrderNumber: validationRules.optionalText(),
    ocOrderDate: validationRules.optionalText(),
    ccAvailable: validationRules.optionalText(),
    ccNumber: validationRules.optionalText(),
    declarationAccepted: validationRules.acceptedCheckbox("Please accept the declaration."),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    const lat = Number(toCleanString(values.latitude));
    if (toCleanString(values.latitude) && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Please enter a valid latitude between -90 and 90.",
      });
    }

    const lng = Number(toCleanString(values.longitude));
    if (toCleanString(values.longitude) && (!Number.isFinite(lng) || lng < -180 || lng > 180)) {
      ctx.addIssue({
        code: "custom",
        path: ["longitude"],
        message: "Please enter a valid longitude between -180 and 180.",
      });
    }

    if (values.assessmentType === "OC_RECEIVED") {
      if (!toCleanString(values.ocOrderNumber)) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderNumber"],
          message: "Please enter OC Order Number.",
        });
      }
      if (!toCleanString(values.ocOrderDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["ocOrderDate"],
          message: "Please select OC Order Date.",
        });
      }
    }

    if (values.assessmentType === "OC_NOT_RECEIVED") {
      if (!toCleanString(values.ccAvailable)) {
        ctx.addIssue({
          code: "custom",
          path: ["ccAvailable"],
          message: "Please select whether CC is available.",
        });
      } else if (values.ccAvailable === "YES" && !toCleanString(values.ccNumber)) {
        ctx.addIssue({
          code: "custom",
          path: ["ccNumber"],
          message: "Please enter CC Number.",
        });
      }
    }
  });

export const propertyDemolitionValidationSchema = z
  .object({
    applicantAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Applicant Aadhaar Card Number.",
    }),
    email: validationRules.email({ required: false }),
    mobileNumber: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
      invalidMessage: "Please enter a valid 10-digit mobile number.",
    }),
    address: validationRules.requiredText("Please enter Address."),
    propertyTaxNumber: validationRules.requiredText("Please enter Property Tax Number."),
    licenceNumber: validationRules.requiredText("Please enter Licence Number."),
    demolitionReason: validationRules.requiredText("Please enter Demolition Reason."),
    demolitionStartDate: validationRules.requiredText("Please enter Demolition Start Date."),
    demolitionEndDate: validationRules.requiredText("Please enter Demolition End Date."),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the self-declaration and undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    addDateRangeIssue(
      values.demolitionStartDate,
      values.demolitionEndDate,
      ctx,
      "demolitionEndDate",
      "Demolition end date cannot be earlier than start date."
    );
  });

export const propertyOwnershipTransferValidationSchema = (documentOptions = {}) =>
  z
    .object({
      ownerId: validationRules.requiredText("Please enter Owner ID."),
      ownerName: validationRules.alphaName({
        requiredMessage: "Please enter Owner Name.",
        invalidMessage: "Numbers are not allowed in Owner Name.",
      }),
      ownerNameMr: validationRules.alphaName({
        requiredMessage: "Please enter Owner Name in Marathi.",
        invalidMessage: "Numbers are not allowed in Owner Name in Marathi.",
      }),
      gender: validationRules.requiredText("Please select Gender."),
      mobileNumber: validationRules.mobile({
        strict: true,
        requiredMessage: "Please enter Mobile Number.",
        invalidMessage: "Please enter a valid 10-digit mobile number.",
      }),
      email: validationRules.email({ required: false }),
      propertyTaxNumber: validationRules.requiredText("Please enter Property Tax Number."),
      transferType: validationRules.requiredText("Please select Transfer Type."),
      registrationNumber: validationRules.requiredText(
        "Please enter Registration / Certificate / Order Number."
      ),
      previousOwnerId: validationRules.requiredText("Please enter Previous Owner ID."),
      previousOwnerMobile: validationRules.mobile({
        strict: true,
        requiredMessage: "Please enter Previous Owner Mobile Number.",
        invalidMessage: "Please enter a valid 10-digit previous owner mobile number.",
      }),
      previousOwnerEmail: validationRules.email({ required: false }),
      ownerOtp: validationRules.otp({
        min: 6,
        max: 6,
        requiredMessage: "Please enter New Owner OTP.",
        invalidMessage: "Please enter a valid 6-digit New Owner OTP.",
      }),
      previousOwnerOtp: validationRules.optionalText(),
      declarationAccepted: validationRules.acceptedCheckbox(
        "Please accept the Self-Declaration and Undertaking."
      ),
    })
    .passthrough()
    .superRefine((values, ctx) => {
      if (
        values.identificationType === "AADHAAR" &&
        toCleanString(values.ownerId) &&
        !REGEX.aadhaar.test(toCleanString(values.ownerId))
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["ownerId"],
          message: "Please enter a valid 12-digit Aadhaar number.",
        });
      }

      if (
        ["SALE", "GIFT"].includes(values.transferType) &&
        toCleanString(values.previousOwnerOtp) &&
        !/^\d{6}$/.test(toCleanString(values.previousOwnerOtp))
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["previousOwnerOtp"],
          message: "Please enter a valid 6-digit Previous Owner OTP.",
        });
      }

      const applicableDocuments = documentOptions[values.transferType] || [];
      for (const document of applicableDocuments) {
        if (document.required && !values[document.name]) {
          ctx.addIssue({
            code: "custom",
            path: [document.name],
            message: `Please upload ${document.en}.`,
          });
        }
      }
    });

export const propertyTaxExemptionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Owner Aadhaar Number.",
    }),
    gender: validationRules.requiredText("Please select Applicant Gender."),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Full Name.",
      invalidMessage: "Numbers are not allowed in Owner Full Name.",
    }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Owner Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    propertyNumber: validationRules.requiredText("Please enter Property Number."),
    waterConnectionNumber: validationRules.requiredText(
      "Please enter Water Connection Number."
    ),
    propertyAddress: validationRules.requiredText("Please enter Property Address."),
    propertyType: validationRules.requiredText(
      "Please enter Property Type / Construction Type."
    ),
    propertyUsage: validationRules.requiredText("Please enter Property Usage Type."),
    exemptionReason: validationRules.requiredText("Please select Reason for Exemption."),
    otherReason: validationRules.optionalText(),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration and undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (values.exemptionReason === "OTHER" && !toCleanString(values.otherReason)) {
      ctx.addIssue({
        code: "custom",
        path: ["otherReason"],
        message: "Please specify Other Exemption Reason.",
      });
    }
  });

export const propertyTaxReassessmentValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Owner Aadhaar No. / MahaSarathi ID.",
      invalidMessage: "Please enter valid 12 digit Owner Aadhaar Number.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    ownerFullName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Full Name.",
      invalidMessage: "Numbers are not allowed in Owner Full Name.",
    }),
    ownerMobile: validationRules.mobile({
      requiredMessage: "Please enter Owner Mobile No.",
      invalidMessage: "Please enter valid 10 digit Owner Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    propertyCategory: validationRules.requiredText("Please select Property category."),
    reassessmentReasons: z
      .array(z.string())
      .min(1, "Please select at least one Reason for reassessment."),
    propertyNumber: validationRules.requiredText("Please enter Property Number."),
    propertyAddress: validationRules.requiredText("Please enter Full Address of Property."),
    previousArea: validationRules.positiveNumber({
      requiredMessage: "Please enter Previous area of property.",
      invalidMessage: "Please enter a valid Previous area of property.",
    }),
    revisedArea: validationRules.positiveNumber({
      requiredMessage: "Please enter Total area of revised property.",
      invalidMessage: "Please enter a valid Total area of revised property.",
    }),
    previousUsage: validationRules.optionalText(),
    newUsage: validationRules.optionalText(),
    numberOfSubdivisions: validationRules.optionalText(),
    selfDeclarationAccepted: validationRules.acceptedCheckbox(
      "Please read and accept the self-declaration."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    const reasons = Array.isArray(values.reassessmentReasons)
      ? values.reassessmentReasons
      : [];

    if (reasons.includes("changeInUse")) {
      if (!toCleanString(values.previousUsage)) {
        ctx.addIssue({
          code: "custom",
          path: ["previousUsage"],
          message: "Please enter Previous usage of property.",
        });
      }
      if (!toCleanString(values.newUsage)) {
        ctx.addIssue({
          code: "custom",
          path: ["newUsage"],
          message: "Please select New usage of property.",
        });
      }
    }

    if (reasons.includes("subdivision")) {
      const subCount = parseInt(values.numberOfSubdivisions, 10);
      if (isNaN(subCount) || subCount < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["numberOfSubdivisions"],
          message: "Please enter a valid Number of subdivisions.",
        });
        return;
      }

      for (let i = 1; i <= Math.min(subCount, 20); i++) {
        if (!toCleanString(values[`subdivisionNo_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionNo_${i}`],
            message: `Please enter Subdivision No. ${i}.`,
          });
        }
        if (!toCleanString(values[`subdivisionArea_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionArea_${i}`],
            message: `Please enter Area of subdivision ${i} (sq. m.).`,
          });
        }
        if (!toCleanString(values[`subdivisionIgr_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`subdivisionIgr_${i}`],
            message: `Please enter IGR Order / Deed / Court Order details for subdivision ${i}.`,
          });
        }
      }
    }
  });

export const unoccupiedPropertyTaxExemptionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Owner Aadhaar Number.",
      invalidMessage: "Please enter valid 12 digit Owner Aadhaar Number.",
    }),
    ownerMobile: validationRules.mobile({
      requiredMessage: "Please enter Owner Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Owner Mobile Number.",
    }),
    ownerEmail: validationRules.email({ required: false }),
    selfDeclarationAccepted: validationRules.acceptedCheckbox(
      "Please read and accept the self-declaration."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    addDateRangeIssue(
      values.nonOccupancyFrom,
      values.nonOccupancyTo,
      ctx,
      "nonOccupancyTo",
      "Non-occupancy To Date cannot be earlier than From Date."
    );
  });

/* ============================================================================
 * 4. SEWERAGE DEPARTMENT SCHEMA (1 FORM)
 * ============================================================================ */

export const drainageConnectionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Owner Aadhaar Number.",
    }),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Name.",
      invalidMessage: "Numbers are not allowed in Owner Name.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    propertyTaxNumber: validationRules.requiredText("Please enter Property Tax Number."),
    buildingUsage: validationRules.requiredText("Please select Building Usage."),
    drainageAddress: validationRules.requiredText(
      "Please enter Drainage Connection Address."
    ),
    connectionDiameter: validationRules.requiredText("Please enter Connection Diameter."),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration and affidavit."
    ),
  })
  .passthrough();

/* ============================================================================
 * 5. TRADE DEPARTMENT SCHEMAS (3 FORMS)
 * ============================================================================ */

export const tradeLicenseValidationSchema = z
  .object({
    applicationType: validationRules.requiredText("Please select Application Type."),
    applicantAadhaar: validationRules.aadhaarOrMahaSarathi({
      requiredMessage: "Please enter Aadhaar Number / MahaSarathi ID of Applicant.",
    }),
    gender: validationRules.requiredText("Please select Gender of Applicant."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Applicant Name.",
      invalidMessage: "Numbers are not allowed in Applicant Name.",
    }),
    age: validationRules.integerMin(18, {
      requiredMessage: "Please enter Age of Applicant.",
      invalidMessage: "Please enter valid Age (18 or above).",
    }),
    mobileNumber: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    address: validationRules.requiredText("Please enter Address."),
    businessName: validationRules.requiredText("Please enter Name of Business."),
    businessNature: validationRules.requiredText("Please enter Nature of Business Details."),
    businessType: validationRules.requiredText("Please select Business Type."),
    businessTypeOther: validationRules.optionalText(),
    spaceType: validationRules.requiredText("Please select Space Type."),
    spaceTypeOther: validationRules.optionalText(),
    length: validationRules.positiveNumber({
      requiredMessage: "Please enter Length of business premises.",
      invalidMessage: "Please enter valid numeric Length.",
    }),
    width: validationRules.positiveNumber({
      requiredMessage: "Please enter Width of business premises.",
      invalidMessage: "Please enter valid numeric Width.",
    }),
    height: validationRules.positiveNumber({
      requiredMessage: "Please enter Height of business premises.",
      invalidMessage: "Please enter valid numeric Height.",
    }),
    lengthUnit: validationRules.requiredText("Please select Unit for Length."),
    widthUnit: validationRules.requiredText("Please select Unit for Width."),
    heightUnit: validationRules.requiredText("Please select Unit for Height."),
    propertyTaxNumber: validationRules.requiredText(
      "Please enter Property Tax Number (Business Premises)."
    ),
    businessPremisesAddress: validationRules.requiredText(
      "Please enter Address of Place Used for Business."
    ),
    numberOfPartners: validationRules.optionalText(),
    existingLicenseNumber: validationRules.optionalText(),
    existingLicenseExpiryDate: validationRules.optionalText(),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (values.businessType === "Other" && !toCleanString(values.businessTypeOther)) {
      ctx.addIssue({
        code: "custom",
        path: ["businessTypeOther"],
        message: "Please specify Business Type when 'Other' is selected.",
      });
    }

    if (values.spaceType === "Other" && !toCleanString(values.spaceTypeOther)) {
      ctx.addIssue({
        code: "custom",
        path: ["spaceTypeOther"],
        message: "Please specify Space Type when 'Other' is selected.",
      });
    }

    const partnerCount = parseInt(values.numberOfPartners, 10);
    if (values.businessType === "Partnership" || values.businessType === "Company") {
      if (isNaN(partnerCount) || partnerCount < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["numberOfPartners"],
          message:
            "Please enter Number of Partners (at least 1 for Partnership/Company).",
        });
      }
    }

    if (!isNaN(partnerCount) && partnerCount > 0) {
      for (let i = 1; i <= Math.min(partnerCount, 20); i++) {
        if (!toCleanString(values[`partnerName_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerName_${i}`],
            message: `Please enter Business Partner Name for Sr. No. ${i}.`,
          });
        } else if (REGEX.hasDigit.test(toCleanString(values[`partnerName_${i}`]))) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerName_${i}`],
            message: `Numbers are not allowed in Business Partner Name for Sr. No. ${i}.`,
          });
        }
        const partnerAadhaar = toCleanString(values[`partnerAadhaar_${i}`]);
        if (!partnerAadhaar) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerAadhaar_${i}`],
            message: `Please enter Aadhaar Number / MahaSarathi ID for Partner ${i}.`,
          });
        } else if (REGEX.digitsOnly.test(partnerAadhaar) && partnerAadhaar.length !== 12) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerAadhaar_${i}`],
            message: `Please enter valid 12 digit Aadhaar Number for Partner ${i}.`,
          });
        }
      }
    }

    if (values.applicationType === "Renewal of Trade License") {
      if (!toCleanString(values.existingLicenseNumber)) {
        ctx.addIssue({
          code: "custom",
          path: ["existingLicenseNumber"],
          message: "Please enter Existing Trade License Number.",
        });
      }
      if (!toCleanString(values.existingLicenseExpiryDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["existingLicenseExpiryDate"],
          message: "Please select Existing Trade License Expiry Date.",
        });
      }
    }
  });

export const tradeLicenseModificationValidationSchema = z
  .object({
    modificationType: validationRules.requiredText("Please select Type of Modification."),
    tradeLicenseNumber: validationRules.requiredText("Please enter Trade License Number."),
    businessName: validationRules.requiredText("Please enter Name of Business."),
    natureOfBusiness: validationRules.requiredText("Please enter Nature of Business."),
    ownershipDetails: validationRules.requiredText(
      "Please enter Ownership Details of Business."
    ),
    applicantAadhaar: validationRules.aadhaar({
      required: false,
      invalidMessage: "Please enter valid 12 digit Applicant Aadhaar Number.",
    }),
    applicantGender: validationRules.requiredText("Please select Gender of Applicant."),
    applicantName: validationRules.alphaName({
      requiredMessage: "Please enter Name of Applicant.",
      invalidMessage: "Numbers are not allowed in Applicant Name.",
    }),
    email: validationRules.email({ required: false }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    updatedTradeName: validationRules.requiredText("Please enter Updated / New Trade Name."),
    updatedNatureOfTrade: validationRules.requiredText(
      "Please enter Updated Nature of Trade."
    ),
    updatePartnerCount: validationRules.requiredText(
      "Please select whether you want to update Partner Count."
    ),
    updatedPartnerCount: validationRules.optionalText(),
    updatePartnerNames: validationRules.requiredText(
      "Please select whether you want to update Partner Name(s)."
    ),
    tradeLicenseValidUpto: validationRules.requiredText(
      "Please select Trade License Valid Upto date."
    ),
    applicantConsent: validationRules.acceptedCheckbox(
      "Please read and accept the self-declaration and undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (values.updatePartnerCount === "Yes") {
      const count = toCleanString(values.updatedPartnerCount);
      if (!count) {
        ctx.addIssue({
          code: "custom",
          path: ["updatedPartnerCount"],
          message: "Please enter Updated Partner Count.",
        });
      } else if (!REGEX.digitsOnly.test(count) || Number(count) < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["updatedPartnerCount"],
          message: "Updated Partner Count must be a valid positive number.",
        });
      }
    }
  });

export const tradeLicenseTransferValidationSchema = z
  .object({
    transferType: validationRules.requiredText("Please select Type of Transfer."),
    tradeLicenseNumber: validationRules.requiredText("Please enter Trade License Number."),
    oldLicenseHolderName: validationRules.alphaName({
      requiredMessage: "Please enter Old License Holder Name.",
      invalidMessage: "Numbers are not allowed in Old License Holder Name.",
    }),
    applicantAadhaar: validationRules.aadhaarOrMahaSarathi({
      requiredMessage: "Please enter Applicant Aadhaar Number / MahaSarathi ID.",
      invalidMessage: "Please enter valid 12 digit Applicant Aadhaar Number.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    applicantAddress: validationRules.requiredText("Please enter Applicant Address."),
    mobileNumber: validationRules.mobile({ required: false }),
    email: validationRules.email({ required: false }),
    numberOfPartners: validationRules.integerMin(1, {
      requiredMessage: "Please enter Updated Number of Partners.",
      invalidMessage: "Please enter valid Updated Number of Partners (at least 1).",
    }),
    applicantAcceptance: validationRules.acceptedCheckbox(
      "Please read and accept the self-declaration."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    const partnerCount = parseInt(values.numberOfPartners, 10);
    if (!isNaN(partnerCount) && partnerCount >= 1) {
      for (let i = 1; i <= Math.min(partnerCount, 20); i++) {
        if (!toCleanString(values[`partnerName_${i}`])) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerName_${i}`],
            message: `Please enter Partner Name for Sr. No. ${i}.`,
          });
        } else if (REGEX.hasDigit.test(toCleanString(values[`partnerName_${i}`]))) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerName_${i}`],
            message: `Numbers are not allowed in Partner Name for Sr. No. ${i}.`,
          });
        }
        const aadhaar = toCleanString(values[`partnerAadhaar_${i}`]);
        if (!aadhaar) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerAadhaar_${i}`],
            message: `Please enter Aadhaar Number for Partner ${i}.`,
          });
        } else if (REGEX.digitsOnly.test(aadhaar) && aadhaar.length !== 12) {
          ctx.addIssue({
            code: "custom",
            path: [`partnerAadhaar_${i}`],
            message: `Please enter valid 12 digit Aadhaar Number for Partner ${i}.`,
          });
        }
      }
    }
  });

/* ============================================================================
 * 6. WATER DEPARTMENT SCHEMAS (4 FORMS)
 * ============================================================================ */

export const newWaterConnectionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaarOrMahaSarathi({
      requiredMessage: "Please enter Owner Aadhaar Number / MahaSarathi ID.",
    }),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Name.",
      invalidMessage: "Numbers are not allowed in Owner Name.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    mobileNumber: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
      invalidMessage: "Please enter a valid 10-digit mobile number.",
    }),
    email: validationRules.email({ required: false }),
    propertyNumber: validationRules.requiredText("Please enter Property Number."),
    propertyAddress: validationRules.requiredText("Please enter Property Address."),
    connectionUsage: validationRules.requiredText("Please select Connection Usage."),
    connectionPurpose: validationRules.requiredText("Please select Connection Purpose."),
    tapSize: validationRules
      .requiredText("Please select Tap Size.")
      .refine(
        (v) => ["0.5", "0.75", "1", "1.5", "2"].includes(String(v).trim()),
        "Tap size must be 0.5, 0.75, 1, 1.5, or 2 inches."
      ),
    plumberNumber: validationRules.requiredText(
      "Please enter Plumber Empanelment Number."
    ),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration and undertaking."
    ),
  })
  .passthrough();

export const plumberEmpanelmentValidationSchema = z
  .object({
    aadhaarOrMahaSarathi: validationRules.aadhaarOrMahaSarathi({
      requiredMessage: "Please enter Aadhaar Number / MahaSarathi ID.",
    }),
    applicantFullName: validationRules.alphaName({
      requiredMessage: "Please enter Applicant's Full Name.",
      invalidMessage: "Numbers are not allowed in Applicant's Full Name.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    address: validationRules.requiredText("Please enter Address."),
    mobileNumber: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    technicalQualification: validationRules.requiredText(
      "Please enter Technical Qualification."
    ),
    aadhaarLinkedMobile: validationRules.mobile({
      requiredMessage: "Please enter Aadhaar-linked Mobile Number.",
      invalidMessage: "Please enter valid 10 digit Aadhaar-linked Mobile Number.",
    }),
    otp: validationRules.otp({
      min: 4,
      max: 8,
      requiredMessage: "Please enter OTP.",
      invalidMessage: "Please enter valid OTP (4 to 8 digits).",
    }),
    applicantAcceptance: validationRules.acceptedCheckbox(
      "Please read and accept the self-declaration."
    ),
  })
  .passthrough();

export const waterDisconnectionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage: "Please enter Aadhaar Number / MahaSarathi ID.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner Name (As per Aadhaar).",
      invalidMessage: "Numbers are not allowed in Owner Name.",
    }),
    email: validationRules.email({ required: false }),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    waterConnectionNumber: validationRules.requiredText(
      "Please enter Water Connection Number."
    ),
    propertyAddress: validationRules.requiredText(
      "Please enter detailed address of property where water connection is taken."
    ),
    disconnectionType: validationRules.requiredText("Please select Disconnection Type."),
    disconnectionStartDate: validationRules.requiredText(
      "Please select Disconnection Start Date."
    ),
    disconnectionEndDate: validationRules.optionalText(),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration and undertaking."
    ),
  })
  .passthrough()
  .superRefine((values, ctx) => {
    if (
      values.disconnectionType === "Temporary" &&
      !toCleanString(values.disconnectionEndDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["disconnectionEndDate"],
        message: "Please select Disconnection End Date for temporary disconnection.",
      });
    }

    if (values.disconnectionType === "Temporary") {
      addDateRangeIssue(
        values.disconnectionStartDate,
        values.disconnectionEndDate,
        ctx,
        "disconnectionEndDate",
        "Disconnection End Date cannot be earlier than Start Date."
      );
    }
  });

export const waterReconnectionValidationSchema = z
  .object({
    ownerAadhaar: validationRules.aadhaar({
      requiredMessage:
        "Please enter Property Owner's Aadhaar Number / MahaSarathi ID.",
    }),
    ownerName: validationRules.alphaName({
      requiredMessage: "Please enter Owner's Name.",
      invalidMessage: "Numbers are not allowed in Owner's Name.",
    }),
    gender: validationRules.requiredText("Please select Gender."),
    mobile: validationRules.mobile({
      requiredMessage: "Please enter Mobile Number.",
    }),
    email: validationRules.email({ required: false }),
    waterConnectionNumber: validationRules.requiredText(
      "Please enter Water Connection Number to be Reconnected."
    ),
    propertyNumber: validationRules.requiredText("Please enter Property Number."),
    propertyAddress: validationRules.requiredText("Please enter Property Address."),
    declarationAccepted: validationRules.acceptedCheckbox(
      "Please accept the declaration and undertaking."
    ),
  })
  .passthrough();
