const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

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

/**
 * Call Oracle procedure AORTS_WATERDISCONNECTION_APPLI_INS to insert
 * a Water Disconnection application.
 */
async function insertWaterDisconnection(payload) {
  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

  const endDate =
    payload.disconnectionType === "Permanent"
      ? null
      : toNullableDate(payload.disconnectionEndDate);

  const sql = `
    BEGIN
      AORTS_WATERDISCONNECTION_APPLI_INS(
        :in_ulbid,
        :in_UserId,
        :in_AADHAARNO,
        :in_GENDER,
        :in_OWNERNAME,
        :in_OWNERNAME_MAR,
        :in_MOBILENO,
        :in_EMAILID,
        :in_EMAILID_MAR,
        :in_CONNECTIONNO,
        :in_CONNECTIONNO_MAR,
        :in_PROPERTYNO,
        :in_PROPERTYNO_MAR,
        :in_ADDRESS,
        :in_ADDRESS_MAR,
        :in_DISCONNECTIONTYPE,
        :in_STARTDATE,
        :in_ENDDATE,
        :in_PLUMBERNO,
        :in_PLUMBERNO_MAR,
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
    in_GENDER: payload.gender || null,
    in_OWNERNAME: payload.ownerName || null,
    in_OWNERNAME_MAR: payload.ownerNameMr || null,
    in_MOBILENO: toNullableNumber(payload.mobile),
    in_EMAILID: payload.email || null,
    in_EMAILID_MAR: payload.emailMr || null,

    in_CONNECTIONNO: payload.waterConnectionNumber || null,
    in_CONNECTIONNO_MAR: payload.waterConnectionNumberMr || null,
    in_PROPERTYNO: payload.propertyNumber || null,
    in_PROPERTYNO_MAR: payload.propertyNumberMr || null,
    in_ADDRESS: payload.propertyAddress || null,
    in_ADDRESS_MAR: payload.propertyAddressMr || null,

    in_DISCONNECTIONTYPE: payload.disconnectionType || null,
    in_STARTDATE: toNullableDate(payload.disconnectionStartDate),
    in_ENDDATE: endDate,

    in_PLUMBERNO: payload.plumberNumber || null,
    in_PLUMBERNO_MAR: payload.plumberNumberMr || null,

    in_DECLARATION_ACPT: declarationAccepted,
    in_IPADDRESS: payload.ipAddress || "127.0.0.1",
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5010),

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
  insertWaterDisconnection,
};
