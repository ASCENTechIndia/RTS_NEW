
const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

function toNullableString(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return String(value).trim();
}

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

async function insertTradeLicenseTransferApplication(payload) {
  const sql = `
    BEGIN
      AORTS.AORTS_TRADELICENSE_TRANSFER_INS(
        :IN_APPNO,
        :IN_ULBID,
        :IN_CORPID,
        :IN_USERID,
        :IN_TRANSFERTYPE,
        :IN_LICENSENO,
        :IN_OLDHOLDERNAME,
        :IN_IDNUMBER,
        :IN_APPLICANTNAME,
        :IN_GENDER,
        :IN_ADDRESS,
        :IN_ADDRESS_MR,
        :IN_MOBILENO,
        :IN_EMAIL,
        :IN_PARTNERCOUNT,
        :IN_PARTNERNAMES,
        :IN_PARTNERAADHAARS,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const binds = {
    IN_APPNO: toNullableString(payload.appNo),
    IN_ULBID: toNullableNumber(payload.ulbId),
    IN_CORPID: toNullableNumber(payload.corpId),
    IN_USERID: toNullableNumber(payload.userId),

    IN_TRANSFERTYPE: toNullableNumber(payload.transferType),
    IN_LICENSENO: toNullableString(payload.licenseNo),
    IN_OLDHOLDERNAME: toNullableString(payload.oldHolderName),

    IN_IDNUMBER: toNullableString(payload.idNumber),
    IN_APPLICANTNAME: toNullableString(payload.applicantName),
    IN_GENDER: toNullableNumber(payload.gender),
    IN_ADDRESS: toNullableString(payload.address),
    IN_ADDRESS_MR: toNullableString(payload.addressMr),
    IN_MOBILENO: toNullableString(payload.mobileNumber),
    IN_EMAIL: toNullableString(payload.email),

    IN_PARTNERCOUNT: toNullableNumber(payload.partnerCount),
    IN_PARTNERNAMES: toNullableString(payload.partnerNames),
    IN_PARTNERAADHAARS: toNullableString(payload.partnerAadhaars),

    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 4000,
    },
    OUT_APPLINO: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },
    OUT_APPLID: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  const requiredNumbers = [
    ["IN_ULBID", binds.IN_ULBID],
    ["IN_USERID", binds.IN_USERID],
    ["IN_TRANSFERTYPE", binds.IN_TRANSFERTYPE],
    ["IN_GENDER", binds.IN_GENDER],
    ["IN_PARTNERCOUNT", binds.IN_PARTNERCOUNT],
  ];

  const missingNumber = requiredNumbers.find(
    ([, value]) => value === null
  );

  if (missingNumber) {
    throw new Error(`${missingNumber[0]} must be a valid number.`);
  }

  console.log("TRADE LICENSE TRANSFER PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Trade License Transfer procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertTradeLicenseTransferApplication,
};
