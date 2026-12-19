const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");
const { AppError } = require("../../../libs/errors");

function toNumber(val, defaultVal) {
  if (val === undefined || val === null || String(val).trim() === "") {
    return defaultVal;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : defaultVal;
}

function toOracleDate(val) {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) {
    throw new AppError("Invalid date format", 400);
  }
  return d;
}

function resolveIdType(payload) {
  const raw = String(payload.idType ?? payload.identificationType ?? "").trim().toUpperCase();
  if (raw === "1" || raw === "AADHAAR") return 1;
  if (raw === "2" || raw === "MAHASARATHI") return 2;
  const idVal = String(payload.aadhaarOrMahaSarathi || "").trim();
  return /^\d{12}$/.test(idVal) ? 1 : 2;
}

function normalizeGender(val) {
  const raw = String(val || "").trim().toUpperCase();
  if (["MALE", "M", "1"].includes(raw)) return "M";
  if (["FEMALE", "F", "2"].includes(raw)) return "F";
  if (["OTHER", "O", "3"].includes(raw)) return "O";
  return raw;
}

function normalizeDeclaration(val) {
  if (val === false || String(val).trim().toUpperCase() === "N" || String(val).trim().toUpperCase() === "NO") {
    return "N";
  }
  return "Y";
}

async function insertMovieShootingPermission(payload) {
  const sql = `
    BEGIN
      AORTS.AORTS_MOVIESHOOT_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_IDTYPE,
        :in_AADHAARNO,
        :in_AADHAARNO_MAR,
        :in_GENDER,
        :in_PRODUCERNAME,
        :in_PRODUCERNAME_MAR,
        :in_MOBILENO,
        :in_MOBILENO_MAR,
        :in_EMAILID,
        :in_EMAILID_MAR,
        :in_INSTNAME,
        :in_INSTNAME_MAR,
        :in_INSTADDRESS,
        :in_INSTADDRESS_MAR,
        :in_NOCFROMDATE,
        :in_NOCTODATE,
        :in_SHOOTTIMEFROM,
        :in_SHOOTTIMEFROM_MAR,
        :in_SHOOTTIMETO,
        :in_SHOOTTIMETO_MAR,
        :in_MOVIELANG,
        :in_MOVIELANG_MAR,
        :in_SHOOTLOCATION,
        :in_SHOOTLOCATION_MAR,
        :in_DECLARATION_ACpt,
        :in_IPADDRESS,
        :out_errcode,
        :out_ErrMsg,
        :out_AppliNo,
        :out_Applid
      );
    END;
  `;

  const binds = {
    in_ulbid: { val: toNumber(payload.ulbId ?? payload.ulbid, 3), type: oracledb.NUMBER },
    in_corpid: { val: toNumber(payload.corpId ?? payload.corpid, 0), type: oracledb.NUMBER },
    in_serviceid: { val: toNumber(payload.serviceId ?? payload.serviceid, 934), type: oracledb.NUMBER },
    in_UserId: { val: String(payload.userId || payload.submittedBy || "0"), type: oracledb.STRING },
    in_IDTYPE: { val: resolveIdType(payload), type: oracledb.NUMBER },
    in_AADHAARNO: { val: payload.aadhaarOrMahaSarathi || null, type: oracledb.STRING },
    in_AADHAARNO_MAR: {
      val: payload.aadhaarOrMahaSarathiMr || payload.aadhaarOrMahaSarathi || null,
      type: oracledb.STRING,
    },
    in_GENDER: { val: normalizeGender(payload.gender), type: oracledb.STRING },
    in_PRODUCERNAME: { val: payload.applicantName || null, type: oracledb.STRING },
    in_PRODUCERNAME_MAR: {
      val: payload.applicantNameMr || payload.applicantName || null,
      type: oracledb.STRING,
    },
    in_MOBILENO: { val: payload.mobileNumber || null, type: oracledb.STRING },
    in_MOBILENO_MAR: {
      val: payload.mobileNumberMr || payload.mobileNumber || null,
      type: oracledb.STRING,
    },
    in_EMAILID: { val: payload.email || null, type: oracledb.STRING },
    in_EMAILID_MAR: {
      val: payload.emailMr || payload.email || null,
      type: oracledb.STRING,
    },
    in_INSTNAME: { val: payload.productionHouseName || null, type: oracledb.STRING },
    in_INSTNAME_MAR: {
      val: payload.productionHouseNameMr || payload.productionHouseName || null,
      type: oracledb.STRING,
    },
    in_INSTADDRESS: { val: payload.institutionAddress || null, type: oracledb.STRING },
    in_INSTADDRESS_MAR: {
      val: payload.institutionAddressMr || payload.institutionAddress || null,
      type: oracledb.STRING,
    },
    in_NOCFROMDATE: { val: toOracleDate(payload.nocFromDate), type: oracledb.DATE },
    in_NOCTODATE: { val: toOracleDate(payload.nocToDate), type: oracledb.DATE },
    in_SHOOTTIMEFROM: { val: payload.shootingTimeFrom || null, type: oracledb.STRING },
    in_SHOOTTIMEFROM_MAR: {
      val: payload.shootingTimeFromMr || payload.shootingTimeFrom || null,
      type: oracledb.STRING,
    },
    in_SHOOTTIMETO: { val: payload.shootingTimeTo || null, type: oracledb.STRING },
    in_SHOOTTIMETO_MAR: {
      val: payload.shootingTimeToMr || payload.shootingTimeTo || null,
      type: oracledb.STRING,
    },
    in_MOVIELANG: { val: payload.movieLanguage || null, type: oracledb.STRING },
    in_MOVIELANG_MAR: {
      val: payload.movieLanguageMr || payload.movieLanguage || null,
      type: oracledb.STRING,
    },
    in_SHOOTLOCATION: { val: payload.shootingLocation || null, type: oracledb.STRING },
    in_SHOOTLOCATION_MAR: {
      val: payload.shootingLocationMr || payload.shootingLocation || null,
      type: oracledb.STRING,
    },
    in_DECLARATION_ACpt: {
      val: normalizeDeclaration(payload.declarationAccepted),
      type: oracledb.STRING,
    },
    in_IPADDRESS: { val: payload.ipAddress || null, type: oracledb.STRING },

    out_errcode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    out_AppliNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    out_Applid: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new AppError(
      result.error || "Database procedure execution failed",
      500
    );
  }

  return result.outBinds;
}

module.exports = {
  insertMovieShootingPermission,
};
