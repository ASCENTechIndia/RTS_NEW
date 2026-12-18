const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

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

const TRANSFER_TYPE_MAP = {
  SALE: 1,
  INHERITANCE: 2,
  GIFT: 3,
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

const WATER_TYPE_MAP = {
  RESIDENTIAL: 1,
  DOMESTIC: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  OTHER: 3,
};

function splitFullName(fullName = "") {
  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return { first: "", middle: null, last: null };
  }
  if (parts.length === 1) {
    return { first: parts[0], middle: null, last: null };
  }
  if (parts.length === 2) {
    return { first: parts[0], middle: null, last: parts[1] };
  }
  return {
    first: parts[0],
    middle: parts.slice(1, -1).join(" "),
    last: parts[parts.length - 1],
  };
}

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
  if (Number.isInteger(num)) {
    return num;
  }
  const key = String(value).trim().toUpperCase();
  return map[key] ?? null;
}

/**
 * Call Oracle procedure aorts_OWNERSHIP_TRANSFER_INS to insert
 * a Property Ownership Transfer application.
 */
async function insertPropertyOwnershipTransfer(payload) {
  const nameEn = splitFullName(payload.ownerName);
  const nameMr = splitFullName(payload.ownerNameMr);

  const idType =
    ID_TYPE_MAP[String(payload.identificationType || "").trim().toUpperCase()] ||
    null;
  const gender =
    GENDER_MAP[String(payload.gender || "").trim().toUpperCase()] || null;
  const transferType = mapCode(payload.transferType, TRANSFER_TYPE_MAP);
  const usage = mapCode(payload.usageId ?? payload.propertyUsage, USAGE_MAP);
  const waterType = mapCode(
    payload.waterTypeId ?? payload.waterConnectionType,
    WATER_TYPE_MAP
  );

  const zoneId =
    toNullableNumber(payload.zoneId) ?? toNullableNumber(payload.zoneOffice);

  const sql = `
    BEGIN
      aorts_OWNERSHIP_TRANSFER_INS(
        :in_ulbid,
        :in_corpid,
        :in_UserId,
        :in_serviceid,
        :in_IDTYPE,
        :in_IDNUMBER,
        :in_FNAME,
        :in_FNAME_MR,
        :in_MNAME,
        :in_MNAME_MR,
        :in_LNAME,
        :in_LNAME_MR,
        :in_GENDER,
        :in_MOBILENO,
        :in_EMAIL,
        :in_TAXNO,
        :in_EXISTOWNER,
        :in_EXISTOWNER_MR,
        :in_TRANSFERTYPE,
        :in_REGNO,
        :in_TAXDUES,
        :in_PREVIDNO,
        :in_PREVMOBILE,
        :in_PREVEMAIL,
        :in_ZONEID,
        :in_ZONENAME,
        :in_ZONENAME_MR,
        :in_USAGE,
        :in_ADDRESS,
        :in_ADDRESS_MR,
        :in_PINCODE,
        :in_LANDMARK,
        :in_LANDMARK_MR,
        :in_CITYSURVEYNO,
        :in_LATITUDE,
        :in_LONGITUDE,
        :in_ELECCONSNO,
        :in_WATERCONSNO,
        :in_WATERTYPE,
        :in_IPADDRESS,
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
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5003),

    in_IDTYPE: idType,
    in_IDNUMBER: payload.ownerId || null,

    in_FNAME: payload.firstName || nameEn.first || null,
    in_FNAME_MR: payload.firstNameMr || nameMr.first || null,
    in_MNAME: payload.middleName || nameEn.middle || null,
    in_MNAME_MR: payload.middleNameMr || nameMr.middle || null,
    in_LNAME: payload.lastName || nameEn.last || null,
    in_LNAME_MR: payload.lastNameMr || nameMr.last || null,
    in_GENDER: gender,
    in_MOBILENO: payload.mobileNumber || null,
    in_EMAIL: payload.email || null,

    in_TAXNO: payload.propertyTaxNumber || null,
    in_EXISTOWNER: payload.existingOwnerName || null,
    in_EXISTOWNER_MR: payload.existingOwnerNameMr || null,
    in_TRANSFERTYPE: transferType,
    in_REGNO: payload.registrationNumber || null,
    in_TAXDUES: toNullableNumber(payload.existingDues),

    in_PREVIDNO: payload.previousOwnerId || null,
    in_PREVMOBILE: payload.previousOwnerMobile || null,
    in_PREVEMAIL: payload.previousOwnerEmail || null,

    in_ZONEID: zoneId,
    in_ZONENAME: payload.zoneName || payload.zoneOffice || null,
    in_ZONENAME_MR: payload.zoneNameMr || payload.zoneOfficeMr || null,
    in_USAGE: usage,
    in_ADDRESS: payload.propertyAddress || null,
    in_ADDRESS_MR: payload.propertyAddressMr || null,
    in_PINCODE: payload.pinCode || null,
    in_LANDMARK: payload.landmark || null,
    in_LANDMARK_MR: payload.landmarkMr || null,
    in_CITYSURVEYNO: payload.citySurveyNumber || null,
    in_LATITUDE: toNullableNumber(payload.latitude),
    in_LONGITUDE: toNullableNumber(payload.longitude),

    in_ELECCONSNO: payload.electricityConsumerNumber || null,
    in_WATERCONSNO: payload.waterConsumerNumber || null,
    in_WATERTYPE: waterType,

    in_IPADDRESS: payload.ipAddress || "127.0.0.1",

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
  insertPropertyOwnershipTransfer,
};
