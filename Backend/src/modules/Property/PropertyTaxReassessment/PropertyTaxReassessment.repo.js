
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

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

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

const CATEGORY_MAP = {
  CONSTRUCTION: "C",
  C: "C",
  LAND: "L",
  L: "L",
};

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit] ?? digit
  );
}

function toNullableString(value) {
  if (value === undefined || value === null) return null;

  const normalized = String(value).trim();
  return normalized || null;
}

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function toNullableNvarchar(value) {
  const normalized = toNullableString(value);

  if (normalized === null) return null;

  return {
    val: normalized,
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function requireValue(value, fieldName) {
  if (value === null || value === undefined || value === "") {
    throw new Error(`${fieldName} is required or invalid`);
  }

  return value;
}

function mapGender(value) {
  const key = String(value || "").trim().toUpperCase();
  return GENDER_MAP[key] || null;
}

function mapCategory(value) {
  const key = String(value || "").trim().toUpperCase();
  return CATEGORY_MAP[key] || null;
}

function normalizeReasons(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(",");
  }

  return String(value || "").trim();
}

/**
 * Calls AORTS_PROPERTYREASSESSMENT_APPLI_INS
 * to submit a Property Tax Reassessment application.
 */
async function insertPropertyTaxReassessment(payload) {
  const gender = mapGender(payload.gender);
  const category = mapCategory(payload.propertyCategory);

  const reasons = normalizeReasons(payload.reassessmentReasons);

  const declarationAccepted =
    payload.selfDeclarationAccepted === true ||
    ["Y", "YES", "TRUE"].includes(
      String(payload.selfDeclarationAccepted || "")
        .trim()
        .toUpperCase()
    )
      ? "Y"
      : "N";

  const binds = {
    IN_ULBID: requireValue(
      toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
      "ULB ID"
    ),

    IN_USERID: requireValue(
      toNullableString(payload.userId ?? payload.submittedBy),
      "User ID"
    ),

    IN_AADHAARNO: requireValue(
      toNullableString(payload.ownerAadhaar),
      "Aadhaar Number"
    ),

    IN_GENDER: requireValue(gender, "Gender"),

    IN_OWNERNAME: requireValue(
      toNullableString(payload.ownerFullName),
      "Owner Full Name"
    ),

    IN_OWNERNAME_MAR: toNullableNvarchar(
      requireValue(
        toNullableString(payload.ownerFullNameMr),
        "Owner Full Name Marathi"
      )
    ),

    IN_MOBILENO: requireValue(
      toNullableNumber(payload.ownerMobile),
      "Owner Mobile Number"
    ),

    IN_EMAILID: toNullableString(payload.email),

    IN_EMAILID_MAR: toNullableNvarchar(payload.emailMr),

    IN_CATEGORY: requireValue(category, "Property Category"),

    IN_REASON: requireValue(reasons, "Reassessment Reason"),

    IN_PROPERTYNO: requireValue(
      toNullableString(payload.propertyNumber),
      "Property Number"
    ),

    IN_PROPERTYNO_MAR: toNullableNvarchar(payload.propertyNumberMr),

    IN_ADDRESS: requireValue(
      toNullableString(payload.propertyAddress),
      "Property Address"
    ),

    IN_ADDRESS_MAR: toNullableNvarchar(
      requireValue(
        toNullableString(payload.propertyAddressMr),
        "Property Address Marathi"
      )
    ),

    IN_LATITUDE: toNullableNumber(payload.latitude),

    IN_LONGITUDE: toNullableNumber(payload.longitude),

    IN_PREVIOUSAREA: requireValue(
      toNullableNumber(payload.previousArea),
      "Previous Area"
    ),

    IN_REVISEDAREA: requireValue(
      toNullableNumber(payload.revisedArea),
      "Revised Area"
    ),

    IN_IGRORDERNO: toNullableString(payload.igrOrderNumber),

    IN_IGRORDERNO_MAR: toNullableNvarchar(
      payload.igrOrderNumberMr
    ),

    IN_PREVIOUSUSAGE: toNullableString(payload.previousUsage),

    IN_PREVIOUSUSAGE_MAR: toNullableNvarchar(
      payload.previousUsageMr
    ),

    IN_NEWUSAGE: toNullableString(payload.newUsage),

    IN_SUBDIVISIONCOUNT: toNullableNumber(
      payload.numberOfSubdivisions
    ),

    IN_DECLARATION_ACPT: declarationAccepted,

    IN_IPADDRESS:
      toNullableString(payload.ipAddress) || "127.0.0.1",

    IN_SERVICEID: requireValue(
      toNullableNumber(
        payload.serviceId ?? payload.serviceid ?? 5004
      ),
      "Service ID"
    ),

    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },

    OUT_APPLINO: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    OUT_APPLID: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  if (!["M", "F", "O"].includes(binds.IN_GENDER)) {
    throw new Error("Invalid Gender. Allowed values are M, F or O.");
  }

  if (!["C", "L"].includes(binds.IN_CATEGORY)) {
    throw new Error("Invalid Property Category. Allowed values are C or L.");
  }

  const sql = `
    BEGIN
      AORTS_PROPERTYREASSESSMENT_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_AADHAARNO,
        :IN_GENDER,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_MOBILENO,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_CATEGORY,
        :IN_REASON,
        :IN_PROPERTYNO,
        :IN_PROPERTYNO_MAR,
        :IN_ADDRESS,
        :IN_ADDRESS_MAR,
        :IN_LATITUDE,
        :IN_LONGITUDE,
        :IN_PREVIOUSAREA,
        :IN_REVISEDAREA,
        :IN_IGRORDERNO,
        :IN_IGRORDERNO_MAR,
        :IN_PREVIOUSUSAGE,
        :IN_PREVIOUSUSAGE_MAR,
        :IN_NEWUSAGE,
        :IN_SUBDIVISIONCOUNT,
        :IN_DECLARATION_ACPT,
        :IN_IPADDRESS,
        :IN_SERVICEID,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Database procedure execution failed"
    );
  }

  const outBinds = result.outBinds || {};

  // Assumes this procedure uses 9999 as its success code.
  if (Number(outBinds.OUT_ERRCODE) !== 9999) {
    throw new Error(
      outBinds.OUT_ERRMSG ||
        `Property Tax Reassessment failed. Error code: ${outBinds.OUT_ERRCODE}`
    );
  }

  return outBinds;
}

module.exports = {
  insertPropertyTaxReassessment,
};
