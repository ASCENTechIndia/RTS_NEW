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

const ID_TYPE_MAP = {
  AADHAAR: 1,
  A: 1,
  MAHASARATHI: 2,
  M: 2,
};

const CONN_USAGE_MAP = {
  RESIDENTIAL: 1,
  DOMESTIC: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  INSTITUTIONAL: 4,
  OTHER: 4,
};

const CONN_PURPOSE_MAP = {
  FIRST_TIME: 1,
  SIZE_CHANGE: 2,
  OTHER: 3,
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

function mapCode(value, map, fallback = null) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return fallback;
  const num = Number(normalized);
  if (Number.isInteger(num)) return num;
  return map[normalized.toUpperCase()] ?? fallback;
}

/**
 * Call Oracle procedure AORTS_WATERCONNECTION_APPLI_INS to insert
 * a New Water Connection application.
 */
async function insertNewWaterConnection(payload) {
  const idType = mapCode(
    payload.identificationType ?? payload.idType,
    ID_TYPE_MAP,
    1
  );
  const connUsage = mapCode(payload.connectionUsage, CONN_USAGE_MAP);
  const connPurpose = mapCode(payload.connectionPurpose, CONN_PURPOSE_MAP);
  const connType = toNullableNumber(payload.connectionType);
  const tapSize = toNullableNumber(payload.tapSize);

  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

  const sql = `
    BEGIN
      AORTS_WATERCONNECTION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_IDTYPE,
        :IN_AADHAARNO,
        :IN_AADHAARNO_MAR,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_MOBILENO,
        :IN_MOBILENO_MAR,
        :IN_PROP_NO,
        :IN_PROP_NO_MAR,
        :IN_PROPADDRESS,
        :IN_PROPADDRESS_MAR,
        :IN_CONN_USAGE,
        :IN_CONN_PURPOSE,
        :IN_CONN_TYPE,
        :IN_TAPSIZE,
        :IN_PLBRENROL_NO,
        :IN_PLBRENROL_NO_MAR,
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
    IN_IDTYPE: idType,
    IN_AADHAARNO: payload.ownerAadhaar || null,
    IN_AADHAARNO_MAR: payload.ownerAadhaarMr || null,
    IN_OWNERNAME: payload.ownerName || null,
    IN_OWNERNAME_MAR: payload.ownerNameMr || null,
    IN_EMAILID: payload.email || null,
    IN_EMAILID_MAR: payload.emailMr || null,
    IN_MOBILENO: toNullableNumber(payload.mobileNumber),
    IN_MOBILENO_MAR: payload.mobileNumberMr || null,
    IN_PROP_NO: payload.propertyNumber || null,
    IN_PROP_NO_MAR: payload.propertyNumberMr || null,
    IN_PROPADDRESS: payload.propertyAddress || null,
    IN_PROPADDRESS_MAR: payload.propertyAddressMr || null,
    IN_CONN_USAGE: connUsage,
    IN_CONN_PURPOSE: connPurpose,
    IN_CONN_TYPE: connType,
    IN_TAPSIZE: tapSize,
    IN_PLBRENROL_NO: payload.plumberNumber || null,
    IN_PLBRENROL_NO_MAR: payload.plumberNumberMr || null,
    IN_DECLARATION_ACPT: declarationAccepted,
    IN_IPADDRESS: payload.ipAddress || "127.0.0.1",
    IN_SERVICEID: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5008),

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
  insertNewWaterConnection,
};
