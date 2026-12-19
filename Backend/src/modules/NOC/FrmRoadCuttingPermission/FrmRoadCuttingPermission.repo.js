const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

const GENDER_MAP = {
  MALE: 1,
  M: 1,
  FEMALE: 2,
  F: 2,
  OTHER: 3,
  O: 3,
};

const NATURE_MAP = {
  "OFC CABLE": 1,
  CABLE: 2,
  "GAS PIPELINE": 3,
  "ELECTRICAL LINE": 4,
  "SEWERAGE LINE": 5,
  "WATER SUPPLY PIPELINE": 6,
  "OTHER SIMILAR WORKS": 7,
};

const METHOD_MAP = {
  HDD: 1,
  "OPEN TRENCHING": 2,
  PITS: 3,
  DUCT: 4,
};

const PAYMODE_MAP = {
  DD: 1,
  RTGS: 2,
};

const REINSTATEMENT_MAP = {
  APPLICANT_AGENCY: 1,
  MUNICIPAL_ULB: 2,
};

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function mapCode(value, map) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  if (Number.isInteger(num)) return num;
  return map[String(value).trim().toUpperCase()] ?? null;
}

/**
 * Call Oracle procedure AORTS_ROADEXCAVATION_INS to insert
 * a Road Cutting Permission application.
 */
async function insertRoadCuttingPermission(payload) {
  const gender = mapCode(payload.gender, GENDER_MAP);
  const rawNature = Array.isArray(payload.excavationNature)
    ? payload.excavationNature[0]
    : payload.excavationNature;
  const nature = mapCode(rawNature, NATURE_MAP);
  const method = mapCode(payload.excavationMethod, METHOD_MAP);
  const payMode = mapCode(payload.paymentMode, PAYMODE_MAP);
  const reinstatement = mapCode(payload.reinstatementAgency, REINSTATEMENT_MAP);

  const sql = `
    BEGIN
      AORTS_ROADEXCAVATION_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_IDNUMBER,
        :in_GENDER,
        :in_APPLICANTNAME,
        :in_MOBILENO,
        :in_COMPANYNAME,
        :in_COMPANYMOBILE,
        :in_COMPANYEMAIL,
        :in_NATURE,
        :in_OTHERWORK,
        :in_SITELOCATION,
        :in_ORIGIN,
        :in_DESTINATION,
        :in_LENGTH,
        :in_WIDTH,
        :in_DEPTH,
        :in_METHOD,
        :in_SUPERVISORNAME,
        :in_SUPERVISORMOBILE,
        :in_PAYMODE,
        :in_REINSTATEMENT,
        :out_errcode,
        :out_ErrMsg,
        :out_AppliNo,
        :out_Applid
      );
    END;
  `;

  const binds = {
    in_ulbid: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    in_corpid: toNullableNumber(payload.corpId ?? payload.corpid ?? 0),
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5015),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_IDNUMBER: payload.aadhaarNumber || null,
    in_GENDER: gender,
    in_APPLICANTNAME: payload.applicantName || null,
    in_MOBILENO: payload.applicantMobile || null,

    in_COMPANYNAME: payload.companyName || null,
    in_COMPANYMOBILE: payload.companyContact || null,
    in_COMPANYEMAIL: payload.companyEmail || null,

    in_NATURE: nature,
    in_OTHERWORK: payload.otherExcavationNature || null,
    in_SITELOCATION: payload.excavationSite || null,
    in_ORIGIN: payload.originPoint || null,
    in_DESTINATION: payload.destinationPoint || null,
    in_LENGTH: toNullableNumber(payload.excavationLength),
    in_WIDTH: toNullableNumber(payload.excavationWidth),
    in_DEPTH: toNullableNumber(payload.excavationDepth),
    in_METHOD: method,

    in_SUPERVISORNAME: payload.supervisorName || null,
    in_SUPERVISORMOBILE: payload.supervisorContact || null,

    in_PAYMODE: payMode,
    in_REINSTATEMENT: reinstatement,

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
  insertRoadCuttingPermission,
};
