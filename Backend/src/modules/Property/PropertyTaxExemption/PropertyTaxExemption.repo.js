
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

const PROPERTY_TYPE_MAP = {
  RCC: 1,
  "LOAD BEARING": 2,
  "TIN SHED": 3,
  OTHER: 4,
};

const USAGE_TYPE_MAP = {
  RESIDENTIAL: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  "MIXED USE": 4,
  MIXED: 4,
  OTHER: 5,
};

const EXEMPTION_REASON_MAP = {
  PUBLIC_CHARITABLE_TRUST: 1,
  ECOLOGICAL_SCHEME: 2,
  EX_SERVICEMAN: 3,
  OTHER: 4,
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

function mapCode(value, map, fallback = null) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);

  if (Number.isInteger(number)) return number;

  return map[normalized.toUpperCase()] ?? fallback;
}

function requireValue(value, fieldName) {
  if (value === null || value === undefined || value === "") {
    throw new Error(`${fieldName} is required or invalid`);
  }

  return value;
}

async function insertPropertyTaxExemption(payload) {
  const genderKey = String(payload.gender || "")
    .trim()
    .toUpperCase();

  const gender = GENDER_MAP[genderKey] || null;

  const mobile = toNullableNumber(payload.mobile);
  const mobileMar = toNullableNumber(payload.mobileMr) ?? mobile;

  const propertyType = mapCode(
    payload.propertyType,
    PROPERTY_TYPE_MAP,
    PROPERTY_TYPE_MAP.OTHER
  );

  // Oracle parameter is NUMBER, so Marathi field must also contain
  // a numeric property-type code, not Marathi descriptive text.
  const propertyTypeMar =
    mapCode(payload.propertyTypeMr, PROPERTY_TYPE_MAP) ?? propertyType;

  const usageType = mapCode(
    payload.propertyUsage,
    USAGE_TYPE_MAP,
    USAGE_TYPE_MAP.OTHER
  );

  // Oracle parameter is NUMBER, so this must be a numeric usage code.
  const usageTypeMar =
    mapCode(payload.propertyUsageMr, USAGE_TYPE_MAP) ?? usageType;

  const exemptionReason = mapCode(
    payload.exemptionReason,
    EXEMPTION_REASON_MAP
  );

  const declarationAccepted =
    payload.declarationAccepted === true ||
    ["Y", "YES", "TRUE"].includes(
      String(payload.declarationAccepted || "").trim().toUpperCase()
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
      "Owner Aadhaar"
    ),

    IN_AADHAARNO_MAR: toNullableNvarchar(
      payload.ownerAadhaarMr
    ),

    IN_GENDER: requireValue(gender, "Gender"),

    IN_GENDER_MAR: toNullableNvarchar(
      payload.genderMr
    ),

    IN_OWNERNAME: requireValue(
      toNullableString(payload.ownerName),
      "Owner Name"
    ),

    IN_OWNERNAME_MAR: toNullableNvarchar(
      requireValue(
        toNullableString(payload.ownerNameMr),
        "Owner Name Marathi"
      )
    ),

    IN_MOBILENO: requireValue(mobile, "Mobile Number"),

    IN_MOBILENO_MAR: requireValue(
      mobileMar,
      "Mobile Number Marathi"
    ),

    IN_EMAILID: toNullableString(payload.email),

    IN_EMAILID_MAR: toNullableNvarchar(
      payload.emailMr
    ),

    IN_PROPERTYNO: requireValue(
      toNullableString(payload.propertyNumber),
      "Property Number"
    ),

    IN_PROPERTYNO_MAR: toNullableNvarchar(
      payload.propertyNumberMr
    ),

    IN_WATERCONNECTIONNO: requireValue(
      toNullableString(payload.waterConnectionNumber),
      "Water Connection Number"
    ),

    IN_WATERCONNECTIONNO_MAR: toNullableNvarchar(
      payload.waterConnectionNumberMr
    ),

    IN_PROPERTYADDRESS: requireValue(
      toNullableString(payload.propertyAddress),
      "Property Address"
    ),

    IN_PROPERTYADDRESS_MAR: toNullableNvarchar(
      requireValue(
        toNullableString(payload.propertyAddressMr),
        "Property Address Marathi"
      )
    ),

    IN_PROPERTYTYPE: requireValue(
      propertyType,
      "Property Type"
    ),

    IN_PROPERTYTYPE_MAR: requireValue(
      propertyTypeMar,
      "Property Type Marathi Code"
    ),

    IN_USAGETYPE: requireValue(
      usageType,
      "Property Usage"
    ),

    IN_USAGETYPE_MAR: requireValue(
      usageTypeMar,
      "Property Usage Marathi Code"
    ),

    IN_EXEMPTIONREASON: requireValue(
      exemptionReason,
      "Exemption Reason"
    ),

    IN_DECLARATION_ACPT: declarationAccepted,

    IN_IPADDRESS: toNullableString(
      payload.ipAddress
    ) || "127.0.0.1",

    IN_SERVICEID: requireValue(
      toNullableNumber(
        payload.serviceId ?? payload.serviceid ?? 924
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

  const sql = `
    BEGIN
      AORTS_PROPTAXEXEMPTION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_AADHAARNO,
        :IN_AADHAARNO_MAR,
        :IN_GENDER,
        :IN_GENDER_MAR,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_MOBILENO,
        :IN_MOBILENO_MAR,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_PROPERTYNO,
        :IN_PROPERTYNO_MAR,
        :IN_WATERCONNECTIONNO,
        :IN_WATERCONNECTIONNO_MAR,
        :IN_PROPERTYADDRESS,
        :IN_PROPERTYADDRESS_MAR,
        :IN_PROPERTYTYPE,
        :IN_PROPERTYTYPE_MAR,
        :IN_USAGETYPE,
        :IN_USAGETYPE_MAR,
        :IN_EXEMPTIONREASON,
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

  if (Number(outBinds.OUT_ERRCODE) !== 9999) {
    throw new Error(
      outBinds.OUT_ERRMSG ||
      `Property Tax Exemption procedure failed. Error code: ${outBinds.OUT_ERRCODE}`
    );
  }

  return outBinds;
}

module.exports = {
  insertPropertyTaxExemption,
};
