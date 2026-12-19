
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

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );
}

function toNumber(value) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

function toDate(value) {
  if (!value) return null;

  const normalized = normalizeDigits(value).trim();
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) return null;

  return {
    val: date,
    type: oracledb.DATE,
  };
}

function mapAssessmentType(value) {
  const map = {
    OC_RECEIVED: 1,
    OC_NOT_RECEIVED: 2,
    LAND: 3,
  };

  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);

  if (Number.isInteger(number)) return number;

  return map[String(value).trim().toUpperCase()] ?? null;
}

function mapValue(value, mapping) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const normalized = String(value).trim().toUpperCase();

  return mapping[normalized] ?? value;
}

async function insertNewPropertyTaxAssessment(payload) {
  return logPropertyFormInsert("NEW PROPERTY TAX ASSESSMENT", payload);
  const idType = mapValue(payload.identificationType, {
    AADHAAR: "A",
    A: "A",
    MAHASARATHI: "M",
    M: "M",
  });

  const gender = mapValue(payload.gender, {
    MALE: "M",
    M: "M",
    FEMALE: "F",
    F: "F",
    OTHER: "O",
    O: "O",
  });

  const ccAvailable = mapValue(payload.ccAvailable, {
    YES: "Y",
    Y: "Y",
    NO: "N",
    N: "N",
  });

  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted).toUpperCase() === "Y"
      ? "Y"
      : "N";

  const mobile = toNumber(payload.mobile);
  const latitude = toNumber(payload.latitude);
  const longitude = toNumber(payload.longitude);
  const area = toNumber(payload.propertyArea);

  const ocOrderDate = toDate(payload.ocOrderDate);
  const ocOrderDateMr = toDate(payload.ocOrderDateMr);

  const sql = `
    BEGIN
      AORTS.aorts_PROPERTYASSESSMENT_APPLI_INS(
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
    in_ulbid: toNumber(payload.ulbId ?? payload.ulbid),

    // Main procedure accepts VARCHAR2.
    // Must contain a numeric user ID because nested procedure expects NUMBER.
    in_UserId: String(payload.userId ?? payload.submittedBy ?? ""),

    in_IDTYPE: idType,
    in_AADHAARNO: payload.ownerAadhaar || null,
    in_AADHAARNO_MAR: payload.ownerAadhaarMr || null,

    in_GENDER: gender,
    in_OWNERNAME: payload.ownerName || null,
    in_OWNERNAME_MAR: payload.ownerNameMr || null,

    in_MOBILENO: mobile,
    in_MOBILENO_MAR: toNumber(payload.mobileMr) ?? mobile,

    in_EMAILID: payload.email || null,
    in_EMAILID_MAR: payload.emailMr || null,

    in_ASSESSTYPE: mapAssessmentType(payload.assessmentType),

    in_PROPADDRESS: payload.propertyAddress || null,
    in_PROPADDRESS_MAR: payload.propertyAddressMr || null,

    in_LATITUDE: latitude,
    in_LATITUDE_MAR: toNumber(payload.latitudeMr) ?? latitude,

    in_LONGITUDE: longitude,
    in_LONGITUDE_MAR: toNumber(payload.longitudeMr) ?? longitude,

    in_SURVEYNO: payload.citySurveyNumber || null,
    in_SURVEYNO_MAR: payload.citySurveyNumberMr || null,

    in_AREA: area,
    in_AREA_MAR: toNumber(payload.propertyAreaMr) ?? area,

    in_PROPUSE: payload.propertyUsage || null,
    in_PROPUSE_MAR: payload.propertyUsageMr || null,

    in_OCORDERNO: payload.ocOrderNumber || null,
    in_OCORDERNO_MAR: payload.ocOrderNumberMr || null,

    in_OCORDERDATE: ocOrderDate,
    in_OCORDERDATE_MAR: ocOrderDateMr,

    in_CCAVAILABLE: ccAvailable,
    in_CCNO: payload.ccNumber || null,
    in_CCNO_MAR: payload.ccNumberMr || null,

    in_DECLARATION_ACpt: declarationAccepted,

    in_IPADDRESS: payload.ipAddress || "127.0.0.1",

    in_serviceid: toNumber(payload.serviceId ?? payload.serviceid),

    out_errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },

    out_AppliNo: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    out_Applid: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  console.log("PROPERTY ASSESSMENT PROCEDURE INPUT:", {
    ...binds,
    out_errcode: "BIND_OUT",
    out_ErrMsg: "BIND_OUT",
    out_AppliNo: "BIND_OUT",
    out_Applid: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Property Assessment procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertNewPropertyTaxAssessment,
};
