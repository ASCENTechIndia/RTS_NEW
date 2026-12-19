const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

const ID_TYPE_MAP = {
  AADHAAR: 1,
  MAHASARATHI: 2,
};

const GENDER_MAP = {
  MALE: 1,
  FEMALE: 2,
  OTHER: 3,
};

const PURPOSE_MAP = {
  EXHIBITION: 1,
  FIRECRACKER_STALL: 2,
  FESTIVAL: 3,
  CULTURAL_PROGRAMME: 4,
  OTHER: 5,
};

const YES_NO_MAP = {
  YES: 1,
  NO: 2,
};

const FIRE_NOC_MAP = {
  ATTACHED: 1,
  NOT_AVAILABLE: 2,
  NOT_APPLICABLE: 3,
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
 * Call Oracle procedure AORTS_MANDAPSTALL_INS to insert
 * a Mandap / Stall Permission application.
 */
async function insertMandapStallPermission(payload) {
  const idType = mapCode(payload.identificationType, ID_TYPE_MAP);
  const gender = mapCode(payload.gender, GENDER_MAP);
  const purpose = mapCode(payload.purpose, PURPOSE_MAP);
  const onRoad = mapCode(payload.onRoad, YES_NO_MAP);
  const roadDigging = mapCode(payload.roadDigging, YES_NO_MAP);
  const flammable = mapCode(payload.flammableMaterials, YES_NO_MAP);
  const fireNocStatus = mapCode(payload.fireNoc, FIRE_NOC_MAP);

  const sql = `
    BEGIN
      AORTS_MANDAPSTALL_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_IDTYPE,
        :in_IDNUMBER,
        :in_GENDER,
        :in_APPLICANTNAME,
        :in_MOBILENO,
        :in_EMAIL,
        :in_ADDRESS,
        :in_ADDRESS_MR,
        :in_MAPLINK,
        :in_PURPOSE,
        :in_OTHERPURPOSE,
        :in_LENGTH,
        :in_WIDTH,
        :in_HEIGHT,
        :in_EXPECTEDPERSONS,
        :in_STARTDATE,
        :in_ENDDATE,
        :in_ONROAD,
        :in_ROADWIDTHPERCENT,
        :in_ROADDIGGING,
        :in_DIGGINGAREA,
        :in_FLAMMABLE,
        :in_FIRENOCSTATUS,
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
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5007),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_IDTYPE: idType,
    in_IDNUMBER: payload.applicantId || null,
    in_GENDER: gender,
    in_APPLICANTNAME: payload.applicantName || null,
    in_MOBILENO: payload.mobile || null,
    in_EMAIL: payload.email || null,

    in_ADDRESS: payload.mandapAddress || null,
    in_ADDRESS_MR: payload.mandapAddressMr || null,
    in_MAPLINK: payload.googleMapsLink || null,
    in_PURPOSE: purpose,
    in_OTHERPURPOSE: payload.otherPurpose || null,
    in_LENGTH: toNullableNumber(payload.length),
    in_WIDTH: toNullableNumber(payload.width),
    in_HEIGHT: toNullableNumber(payload.height),
    in_EXPECTEDPERSONS: toNullableNumber(payload.expectedPersons),
    in_STARTDATE: toNullableDate(payload.startDate),
    in_ENDDATE: toNullableDate(payload.endDate),

    in_ONROAD: onRoad,
    in_ROADWIDTHPERCENT:
      onRoad === 1 ? toNullableNumber(payload.roadOccupiedPercentage) : null,
    in_ROADDIGGING: roadDigging,
    in_DIGGINGAREA:
      roadDigging === 1 ? toNullableNumber(payload.roadDiggingArea) : null,
    in_FLAMMABLE: flammable,
    in_FIRENOCSTATUS: fireNocStatus,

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
  insertMandapStallPermission,
};
