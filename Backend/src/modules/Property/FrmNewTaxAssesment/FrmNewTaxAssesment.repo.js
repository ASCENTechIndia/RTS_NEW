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
  AADHAAR: "A",
  A: "A",
  MAHASARATHI: "M",
  M: "M",
};

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

const ASSESSMENT_TYPE_MAP = {
  OC_RECEIVED: 1,
  OC_NOT_RECEIVED: 2,
  LAND: 3,
};

const CC_AVAILABLE_MAP = {
  YES: "Y",
  Y: "Y",
  NO: "N",
  N: "N",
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

function toNullableDate(value) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  return { val: parsed, type: oracledb.DATE };
}

function mapAssessmentType(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  if (Number.isInteger(num)) return num;
  return ASSESSMENT_TYPE_MAP[String(value).trim().toUpperCase()] ?? null;
}

/**
 * Call Oracle procedure aorts_PROPERTYASSESSMENT_APPLI_INS to insert
 * a New Property Tax Assessment application.
 */
async function insertNewPropertyTaxAssessment(payload) {
  const idType =
    ID_TYPE_MAP[String(payload.identificationType || "AADHAAR").trim().toUpperCase()] ||
    "A";
  const gender =
    GENDER_MAP[String(payload.gender || "").trim().toUpperCase()] || null;
  const assessType = mapAssessmentType(payload.assessmentType);
  const ccAvailable =
    CC_AVAILABLE_MAP[String(payload.ccAvailable || "").trim().toUpperCase()] ||
    null;

  const mobile = toNullableNumber(payload.mobile);
  const mobileMar = toNullableNumber(payload.mobileMr) ?? mobile;
  const latitude = toNullableNumber(payload.latitude);
  const latitudeMar = toNullableNumber(payload.latitudeMr) ?? latitude;
  const longitude = toNullableNumber(payload.longitude);
  const longitudeMar = toNullableNumber(payload.longitudeMr) ?? longitude;
  const area = toNullableNumber(payload.propertyArea);
  const areaMar = toNullableNumber(payload.propertyAreaMr) ?? area;

  const ocOrderDate = toNullableDate(payload.ocOrderDate);
  const ocOrderDateMar = toNullableDate(payload.ocOrderDateMr) ?? ocOrderDate;

  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

  const sql = `
    BEGIN
      aorts_PROPERTYASSESSMENT_APPLI_INS(
        :in_ulbid,
        :in_UserId,
        :in_IDTYPE,
        :in_AADHAARNO,
        :in_AADHAARNO_MAR,
        :in_GENDER,
        :in_OWNERNAME,
        :in_OWNERNAME_MAR,
        :in_MOBILENO,
        :in_MOBILENO_MAR,
        :in_EMAILID,
        :in_EMAILID_MAR,
        :in_ASSESSTYPE,
        :in_PROPADDRESS,
        :in_PROPADDRESS_MAR,
        :in_LATITUDE,
        :in_LATITUDE_MAR,
        :in_LONGITUDE,
        :in_LONGITUDE_MAR,
        :in_SURVEYNO,
        :in_SURVEYNO_MAR,
        :in_AREA,
        :in_AREA_MAR,
        :in_PROPUSE,
        :in_PROPUSE_MAR,
        :in_OCORDERNO,
        :in_OCORDERNO_MAR,
        :in_OCORDERDATE,
        :in_OCORDERDATE_MAR,
        :in_CCAVAILABLE,
        :in_CCNO,
        :in_CCNO_MAR,
        :in_DECLARATION_ACpt,
        :in_IPADDRESS,
        :in_serviceid,
        :out_errcode,
        :out_ErrMsg,
        :out_AppliNo,
        :out_Applid
      );
    END;
  `;

  const binds = {
    in_ulbid: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,
    in_IDTYPE: idType,
    in_AADHAARNO: payload.ownerAadhaar || null,
    in_AADHAARNO_MAR: payload.ownerAadhaarMr || null,
    in_GENDER: gender,
    in_OWNERNAME: payload.ownerName || null,
    in_OWNERNAME_MAR: payload.ownerNameMr || null,
    in_MOBILENO: mobile,
    in_MOBILENO_MAR: mobileMar,
    in_EMAILID: payload.email || null,
    in_EMAILID_MAR: payload.emailMr || null,
    in_ASSESSTYPE: assessType,
    in_PROPADDRESS: payload.propertyAddress || null,
    in_PROPADDRESS_MAR: payload.propertyAddressMr || null,
    in_LATITUDE: latitude,
    in_LATITUDE_MAR: latitudeMar,
    in_LONGITUDE: longitude,
    in_LONGITUDE_MAR: longitudeMar,
    in_SURVEYNO: payload.citySurveyNumber || null,
    in_SURVEYNO_MAR: payload.citySurveyNumberMr || null,
    in_AREA: area,
    in_AREA_MAR: areaMar,
    in_PROPUSE: payload.propertyUsage || null,
    in_PROPUSE_MAR: payload.propertyUsageMr || null,
    in_OCORDERNO: payload.ocOrderNumber || null,
    in_OCORDERNO_MAR: payload.ocOrderNumberMr || null,
    in_OCORDERDATE: ocOrderDate,
    in_OCORDERDATE_MAR: ocOrderDateMar,
    in_CCAVAILABLE: ccAvailable,
    in_CCNO: payload.ccNumber || null,
    in_CCNO_MAR: payload.ccNumberMr || null,
    in_DECLARATION_ACpt: declarationAccepted,
    in_IPADDRESS: payload.ipAddress || "127.0.0.1",
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5001),

    out_errcode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    out_AppliNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    out_Applid: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(result.error || "Database procedure execution failed");
  }

  return result.outBinds;
}

module.exports = {
  insertNewPropertyTaxAssessment,
};
