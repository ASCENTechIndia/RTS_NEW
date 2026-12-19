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

const USAGE_MAP = {
  RESIDENTIAL: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  "MIXED USE": 4,
  MIXED: 4,
  OTHER: 5,
};

const CONST_TYPE_MAP = {
  RCC: 1,
  "LOAD BEARING": 2,
  "TIN SHED": 3,
  OTHER: 4,
};

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toNullableDate(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const parsed = new Date(String(value).trim());
  if (Number.isNaN(parsed.getTime())) return null;
  return { val: parsed, type: oracledb.DATE };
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
 * Call Oracle procedure AORTS_TAXEXEMPTION_INS to insert
 * an Unoccupied Property Tax Exemption application.
 */
async function insertUnoccupiedPropertyTaxExemption(payload) {
  const gender = mapCode(payload.gender, GENDER_MAP);
  const serviceType = toNullableNumber(payload.serviceType ?? 2);
  const propertyType = toNullableNumber(payload.propertyType);
  const constType = mapCode(
    payload.constType ?? payload.propertyTypeConstruction,
    CONST_TYPE_MAP
  );
  const usage = mapCode(
    payload.usageId ?? payload.propertyUsageType,
    USAGE_MAP
  );

  const sql = `
    BEGIN
      AORTS_TAXEXEMPTION_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_SERVICETYPE,
        :in_IDNUMBER,
        :in_OWNERNAME,
        :in_OWNERNAME_MR,
        :in_GENDER,
        :in_MOBILENO,
        :in_EMAIL,
        :in_PROPERTYNO,
        :in_WATERNO,
        :in_ADDRESS,
        :in_ADDRESS_MR,
        :in_PROPERTYTYPE,
        :in_CONSTTYPE,
        :in_USAGE,
        :in_ELECCOMPANY,
        :in_ELECCOMPANY_MR,
        :in_ELECCONSNO,
        :in_ACKNO,
        :in_VACANTFROM,
        :in_VACANTTO,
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
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5006),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_SERVICETYPE: serviceType,

    in_IDNUMBER: payload.ownerAadhaar || null,
    in_OWNERNAME: payload.ownerName || null,
    in_OWNERNAME_MR: payload.ownerNameMr || null,
    in_GENDER: gender,
    in_MOBILENO: payload.ownerMobile || null,
    in_EMAIL: payload.ownerEmail || null,

    in_PROPERTYNO: payload.propertyNumber || null,
    in_WATERNO: payload.waterNumber || null,
    in_ADDRESS: payload.propertyAddress || null,
    in_ADDRESS_MR: payload.propertyAddressMr || null,
    in_PROPERTYTYPE: propertyType,
    in_CONSTTYPE: constType,
    in_USAGE: usage,
    in_ELECCOMPANY: payload.electricityCompanyName || null,
    in_ELECCOMPANY_MR: payload.electricityCompanyNameMr || null,
    in_ELECCONSNO: payload.electricityConsumerNumber || null,

    in_ACKNO: payload.acknowledgementNumber || null,
    in_VACANTFROM: toNullableDate(payload.nonOccupancyFrom),
    in_VACANTTO: toNullableDate(payload.nonOccupancyTo),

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
  insertUnoccupiedPropertyTaxExemption,
};
