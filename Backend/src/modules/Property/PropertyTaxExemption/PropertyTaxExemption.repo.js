const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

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
  return String(value).replace(/[०-९]/g, (d) => DEVANAGARI_TO_ASCII[d] ?? d);
}

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function mapCode(value, map) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;
  const num = Number(normalized);
  if (Number.isInteger(num)) return num;
  return map[normalized.toUpperCase()] ?? null;
}

/**
 * Call Oracle procedure AORTS_PROPTAXEXEMPTION_APPLI_INS to insert
 * a Property Tax Exemption application.
 */
async function insertPropertyTaxExemption(payload) {
  const gender =
    GENDER_MAP[String(payload.gender || "").trim().toUpperCase()] || null;
  const mobile = toNullableNumber(payload.mobile);
  const mobileMar = toNullableNumber(payload.mobileMr) ?? mobile;

  const propertyType = mapCode(payload.propertyType, PROPERTY_TYPE_MAP);
  const propertyTypeMar =
    mapCode(payload.propertyTypeMr, PROPERTY_TYPE_MAP) ?? propertyType;

  const usageType = mapCode(payload.propertyUsage, USAGE_TYPE_MAP);
  const usageTypeMar =
    mapCode(payload.propertyUsageMr, USAGE_TYPE_MAP) ?? usageType;

  const exemptionReason = mapCode(payload.exemptionReason, EXEMPTION_REASON_MAP);

  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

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

  const binds = {
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    IN_USERID: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,
    IN_AADHAARNO: payload.ownerAadhaar || null,
    IN_AADHAARNO_MAR: payload.ownerAadhaarMr || null,
    IN_GENDER: gender,
    IN_GENDER_MAR: payload.genderMr || null,
    IN_OWNERNAME: payload.ownerName || null,
    IN_OWNERNAME_MAR: payload.ownerNameMr || null,
    IN_MOBILENO: mobile,
    IN_MOBILENO_MAR: mobileMar,
    IN_EMAILID: payload.email || null,
    IN_EMAILID_MAR: payload.emailMr || null,
    IN_PROPERTYNO: payload.propertyNumber || null,
    IN_PROPERTYNO_MAR: payload.propertyNumberMr || null,
    IN_WATERCONNECTIONNO: payload.waterConnectionNumber || null,
    IN_WATERCONNECTIONNO_MAR: payload.waterConnectionNumberMr || null,
    IN_PROPERTYADDRESS: payload.propertyAddress || null,
    IN_PROPERTYADDRESS_MAR: payload.propertyAddressMr || null,
    IN_PROPERTYTYPE: propertyType,
    IN_PROPERTYTYPE_MAR: propertyTypeMar,
    IN_USAGETYPE: usageType,
    IN_USAGETYPE_MAR: usageTypeMar,
    IN_EXEMPTIONREASON: exemptionReason,
    IN_DECLARATION_ACPT: declarationAccepted,
    IN_IPADDRESS: payload.ipAddress || "127.0.0.1",
    IN_SERVICEID: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5005),

    OUT_ERRCODE: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    OUT_ERRMSG: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    OUT_APPLINO: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    OUT_APPLID: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(result.error || "Database procedure execution failed");
  }

  return result.outBinds;
}

module.exports = {
  insertPropertyTaxExemption,
};
