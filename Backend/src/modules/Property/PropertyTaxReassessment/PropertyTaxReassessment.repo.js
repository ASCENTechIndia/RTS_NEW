const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

const CATEGORY_MAP = {
  CONSTRUCTION: "C",
  C: "C",
  LAND: "L",
  L: "L",
};

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Call Oracle procedure AORTS_PROPERTYREASSESSMENT_APPLI_INS to insert
 * a Property Tax Reassessment application.
 */
async function insertPropertyTaxReassessment(payload) {
  const gender =
    GENDER_MAP[String(payload.gender || "").trim().toUpperCase()] || null;
  const category =
    CATEGORY_MAP[
      String(payload.propertyCategory || "").trim().toUpperCase()
    ] || null;

  const reason = Array.isArray(payload.reassessmentReasons)
    ? payload.reassessmentReasons.join(",")
    : String(payload.reassessmentReasons || "").trim();

  const declarationAccepted =
    payload.selfDeclarationAccepted === true ||
    String(payload.selfDeclarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

  const sql = `
    BEGIN
      AORTS_PROPERTYREASSESSMENT_APPLI_INS(
        :in_ulbid,
        :in_UserId,
        :in_AADHAARNO,
        :in_GENDER,
        :in_OWNERNAME,
        :in_OWNERNAME_MAR,
        :in_MOBILENO,
        :in_EMAILID,
        :in_EMAILID_MAR,
        :in_CATEGORY,
        :in_REASON,
        :in_PROPERTYNO,
        :in_PROPERTYNO_MAR,
        :in_ADDRESS,
        :in_ADDRESS_MAR,
        :in_LATITUDE,
        :in_LONGITUDE,
        :in_PREVIOUSAREA,
        :in_REVISEDAREA,
        :in_IGRORDERNO,
        :in_IGRORDERNO_MAR,
        :in_PREVIOUSUSAGE,
        :in_PREVIOUSUSAGE_MAR,
        :in_NEWUSAGE,
        :in_SUBDIVISIONCOUNT,
        :in_DECLARATION_ACPT,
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

    in_AADHAARNO: payload.ownerAadhaar || null,
    in_GENDER: gender,
    in_OWNERNAME: payload.ownerFullName || null,
    in_OWNERNAME_MAR: payload.ownerFullNameMr || null,
    in_MOBILENO: toNullableNumber(payload.ownerMobile),
    in_EMAILID: payload.email || null,
    in_EMAILID_MAR: payload.emailMr || null,

    in_CATEGORY: category,
    in_REASON: reason || null,
    in_PROPERTYNO: payload.propertyNumber || null,
    in_PROPERTYNO_MAR: payload.propertyNumberMr || null,
    in_ADDRESS: payload.propertyAddress || null,
    in_ADDRESS_MAR: payload.propertyAddressMr || null,
    in_LATITUDE: toNullableNumber(payload.latitude),
    in_LONGITUDE: toNullableNumber(payload.longitude),
    in_PREVIOUSAREA: toNullableNumber(payload.previousArea),
    in_REVISEDAREA: toNullableNumber(payload.revisedArea),
    in_IGRORDERNO: payload.igrOrderNumber || null,
    in_IGRORDERNO_MAR: payload.igrOrderNumberMr || null,

    in_PREVIOUSUSAGE: payload.previousUsage || null,
    in_PREVIOUSUSAGE_MAR: payload.previousUsageMr || null,
    in_NEWUSAGE: payload.newUsage || null,

    in_SUBDIVISIONCOUNT: toNullableNumber(payload.numberOfSubdivisions),

    in_DECLARATION_ACPT: declarationAccepted,

    in_IPADDRESS: payload.ipAddress || "127.0.0.1",
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5004),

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
  insertPropertyTaxReassessment,
};
