
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

const CONST_TYPE_MAP = {
  RCC: 1,
  "LOAD BEARING": 2,
  "TIN SHED": 3,
  OTHER: 4,
};

const USAGE_MAP = {
  RESIDENTIAL: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  "MIXED USE": 4,
  MIXED: 4,
  OTHER: 5,
};

function toNullableString(value) {
  if (value === undefined || value === null) return null;

  const normalized = String(value).trim();
  return normalized || null;
}

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toNullableDate(value) {
  if (!value || !String(value).trim()) return null;

  // Handle date-only values without timezone shifting.
  const dateString = String(value).trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ? new Date(`${dateString}T00:00:00`)
    : new Date(dateString);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date value: ${dateString}`);
  }

  return {
    val: parsed,
    type: oracledb.DATE,
  };
}

function mapCode(value, map, fieldName, fallback = undefined) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const normalized = String(value).trim();
  const numericValue = Number(normalized);

  if (Number.isInteger(numericValue)) {
    return numericValue;
  }

  const mappedValue = map[normalized.toUpperCase()];

  if (mappedValue === undefined) {
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`Invalid ${fieldName}: ${value}`);
  }

  return mappedValue;
}

function mapGender(value) {
  const normalized = String(value || "").trim().toUpperCase();
  return GENDER_MAP[normalized] || null;
}

/**
 * Calls AORTS_TAXEXEMPTION_INS
 * Unoccupied Property Tax Exemption
 */
async function insertUnoccupiedPropertyTaxExemption(payload) {
  const gender = mapGender(payload.gender);

  const constType = mapCode(
    payload.constType ?? payload.propertyTypeConstruction,
    CONST_TYPE_MAP,
    "Construction Type",
    CONST_TYPE_MAP.OTHER
  );

  const usage = mapCode(
    payload.usage ?? payload.usageId ?? payload.propertyUsageType,
    USAGE_MAP,
    "Property Usage",
    USAGE_MAP.OTHER
  );

  const binds = {
    // 1
    IN_ULBID: toNullableNumber(payload.ulbId),

    // 2
    IN_CORPID: toNullableNumber(payload.corpId),

    // 3
    IN_SERVICEID: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 923),

    // 4
    IN_USERID: toNullableString(payload.userId),

    // 5 - VARCHAR2
    IN_SERVICETYPE: toNullableString(payload.serviceType),

    // 6 - NUMBER
    IN_IDTYPE: toNullableNumber(payload.idType),

    // 7
    IN_IDNUMBER: toNullableString(
      payload.idNumber ?? payload.ownerAadhaar
    ),

    // 8
    IN_OWNERNAME: toNullableString(payload.ownerName),

    // 9
    IN_OWNERNAME_MR: toNullableString(payload.ownerNameMr),

    // 10 - VARCHAR2: M / F / O
    IN_GENDER: gender,

    // 11 - NUMBER
    IN_MOBILENO: toNullableNumber(payload.ownerMobile),

    // 12
    IN_EMAIL: toNullableString(payload.ownerEmail),

    // 13
    IN_PROPERTYNO: toNullableString(payload.propertyNumber),

    // 14
    IN_WATERNO: toNullableString(payload.waterNumber),

    // 15
    IN_ADDRESS: toNullableString(payload.propertyAddress),

    // 16
    IN_ADDRESS_MR: toNullableString(payload.propertyAddressMr),

    // 17 - NUMBER
    IN_CONSTTYPE: constType,

    // 18 - NUMBER
    IN_USAGE: usage,

    // 19
    IN_ELECCOMPANY: toNullableString(payload.electricityCompanyName),

    // 20
    IN_ELECCOMPANY_MR: toNullableString(payload.electricityCompanyNameMr),

    // 21
    IN_ELECCONSNO: toNullableString(payload.electricityConsumerNumber),

    // 22
    IN_ACKNO: toNullableString(payload.acknowledgementNumber),

    // 23 - DATE
    IN_VACANTFROM: toNullableDate(payload.nonOccupancyFrom),

    // 24 - DATE
    IN_VACANTTO: toNullableDate(payload.nonOccupancyTo),

    // 25 - OUT NUMBER
    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    // 26 - OUT VARCHAR2
    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },

    // 27 - OUT VARCHAR2
    OUT_APPLINO: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    // 28 - OUT NUMBER
    OUT_APPLID: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  // Validate required mapped values before calling Oracle.
  const requiredBinds = [
    "IN_ULBID",
    "IN_CORPID",
    "IN_SERVICEID",
    "IN_USERID",
    "IN_SERVICETYPE",
    "IN_IDTYPE",
    "IN_IDNUMBER",
    "IN_OWNERNAME",
    "IN_GENDER",
    "IN_MOBILENO",
    "IN_PROPERTYNO",
    "IN_ADDRESS",
    "IN_CONSTTYPE",
    "IN_USAGE",
  ];

  for (const key of requiredBinds) {
    if (
      binds[key] === null ||
      binds[key] === undefined ||
      binds[key] === ""
    ) {
      throw new Error(`${key} is required or invalid`);
    }
  }

  const sql = `
    BEGIN
      AORTS_TAXEXEMPTION_INS(
        :IN_ULBID,
        :IN_CORPID,
        :IN_SERVICEID,
        :IN_USERID,
        :IN_SERVICETYPE,
        :IN_IDTYPE,
        :IN_IDNUMBER,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MR,
        :IN_GENDER,
        :IN_MOBILENO,
        :IN_EMAIL,
        :IN_PROPERTYNO,
        :IN_WATERNO,
        :IN_ADDRESS,
        :IN_ADDRESS_MR,
        :IN_CONSTTYPE,
        :IN_USAGE,
        :IN_ELECCOMPANY,
        :IN_ELECCOMPANY_MR,
        :IN_ELECCONSNO,
        :IN_ACKNO,
        :IN_VACANTFROM,
        :IN_VACANTTO,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const result = await executeProcedure({ sql, binds });

  if (!result || !result.success) {
    throw new Error(
      result?.error || "Oracle procedure execution failed"
    );
  }

  return result.outBinds || {};
}

module.exports = {
  insertUnoccupiedPropertyTaxExemption,
};
