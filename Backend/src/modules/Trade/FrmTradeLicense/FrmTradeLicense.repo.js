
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

function toOracleDate(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date. Use YYYY-MM-DD format.");
  }

  return date;
}

async function insertTradeLicenseApplication(payload) {
  const sql = `
    BEGIN
      AORTS.AORTS_TRADELICENSE_INS(
        :IN_APPNO,
        :IN_ULBID,
        :IN_CORPID,
        :IN_USERID,
        :IN_APPTYPE,
        :IN_IDNUMBER,
        :IN_GENDER,
        :IN_MOBILENO,
        :IN_ADDRESS,
        :IN_ADDRESS_MR,
        :IN_EMAIL,
        :IN_BUSINESSNAME,
        :IN_BUSINESSNAME_MR,
        :IN_BUSINESSDETAILS,
        :IN_BUSINESSDETAILS_MR,
        :IN_BUSINESSTYPE,
        :IN_OTHERBUSINESSTYPE,
        :IN_SPACETYPE,
        :IN_OTHERSPACETYPE,
        :IN_LENGTH,
        :IN_LENGTHUNIT,
        :IN_WIDTH,
        :IN_WIDTHUNIT,
        :IN_HEIGHT,
        :IN_HEIGHTUNIT,
        :IN_PROPERTYTAXNO,
        :IN_PREMISESADDRESS,
        :IN_PREMISESADDRESS_MR,
        :IN_PARTNERCOUNT,
        :IN_PARTNERNAMES,
        :IN_PARTNERIDS,
        :IN_PARTNERNAMES_MR,
        :IN_EXISTINGLICENSENO,
        :IN_EXISTINGEXPIRYDATE,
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
    IN_APPTYPE: toNullableNumber(payload.appType),

    IN_IDNUMBER: toNullableString(payload.idNumber),
    IN_GENDER: toNullableNumber(payload.gender),
    IN_MOBILENO: toNullableString(payload.mobileNumber),
    IN_ADDRESS: toNullableString(payload.address),
    IN_ADDRESS_MR: toNullableString(payload.addressMr),
    IN_EMAIL: toNullableString(payload.email),

    IN_BUSINESSNAME: toNullableString(payload.businessName),
    IN_BUSINESSNAME_MR: toNullableString(payload.businessNameMr),
    IN_BUSINESSDETAILS: toNullableString(payload.businessDetails),
    IN_BUSINESSDETAILS_MR: toNullableString(payload.businessDetailsMr),
    IN_BUSINESSTYPE: toNullableNumber(payload.businessType),
    IN_OTHERBUSINESSTYPE: toNullableString(payload.otherBusinessType),
    IN_SPACETYPE: toNullableNumber(payload.spaceType),
    IN_OTHERSPACETYPE: toNullableString(payload.otherSpaceType),

    IN_LENGTH: toNullableNumber(payload.length),
    IN_LENGTHUNIT: toNullableString(payload.lengthUnit),
    IN_WIDTH: toNullableNumber(payload.width),
    IN_WIDTHUNIT: toNullableString(payload.widthUnit),
    IN_HEIGHT: toNullableNumber(payload.height),
    IN_HEIGHTUNIT: toNullableString(payload.heightUnit),
    IN_PROPERTYTAXNO: toNullableString(payload.propertyTaxNo),
    IN_PREMISESADDRESS: toNullableString(payload.premisesAddress),
    IN_PREMISESADDRESS_MR: toNullableString(payload.premisesAddressMr),

    IN_PARTNERCOUNT: toNullableNumber(payload.partnerCount),
    IN_PARTNERNAMES: toNullableString(payload.partnerNames),
    IN_PARTNERIDS: toNullableString(payload.partnerIds),
    IN_PARTNERNAMES_MR: toNullableString(payload.partnerNamesMr),

    IN_EXISTINGLICENSENO: toNullableString(payload.existingLicenseNo),
    IN_EXISTINGEXPIRYDATE: toOracleDate(payload.existingExpiryDate),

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
    ["IN_APPTYPE", binds.IN_APPTYPE],
    ["IN_GENDER", binds.IN_GENDER],
    ["IN_BUSINESSTYPE", binds.IN_BUSINESSTYPE],
    ["IN_SPACETYPE", binds.IN_SPACETYPE],
    ["IN_LENGTH", binds.IN_LENGTH],
    ["IN_WIDTH", binds.IN_WIDTH],
    ["IN_HEIGHT", binds.IN_HEIGHT],
  ];

  const missingNumber = requiredNumbers.find(
    ([, value]) => value === null
  );

  if (missingNumber) {
    throw new Error(`${missingNumber[0]} must be a valid number.`);
  }

  console.log("TRADE LICENSE PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Trade License procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertTradeLicenseApplication,
};
