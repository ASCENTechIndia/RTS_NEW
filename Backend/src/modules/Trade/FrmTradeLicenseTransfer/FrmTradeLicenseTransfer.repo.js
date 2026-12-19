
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

function mapCode(value, map) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  if (Number.isInteger(num)) return num;
  return map[String(value).trim().toUpperCase()] ?? null;
}

function joinDynamicList(payload, directKey, prefix, count) {
  const direct = toNullableString(payload[directKey]);
  if (direct) return direct;
  const n = toNullableNumber(count);
  if (!n || n <= 0) return null;
  const items = [];
  for (let i = 1; i <= n; i++) {
    const val = toNullableString(payload[`${prefix}${i}`]);
    if (val) items.push(val);
  }
  return items.length ? items.join("$") : null;
}

const TRANSFER_TYPE_MAP = {
  "BY INHERITANCE": 1,
  INHERITANCE: 1,
  "BY TRANSFER": 2,
  TRANSFER: 2,
};

const GENDER_MAP = {
  MALE: 1,
  M: 1,
  FEMALE: 2,
  F: 2,
  OTHER: 3,
  O: 3,
};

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

  const rawPartnerCount = toNullableNumber(
    payload.partnerCount ?? payload.numberOfPartners
  );

  const binds = {
    IN_APPNO: toNullableString(payload.appNo ?? payload.applicationNumber),
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    IN_CORPID: toNullableNumber(payload.corpId ?? payload.corpid ?? 0),
    IN_USERID: toNullableNumber(payload.userId ?? payload.submittedBy),

    IN_TRANSFERTYPE: mapCode(payload.transferType, TRANSFER_TYPE_MAP),
    IN_LICENSENO: toNullableString(
      payload.licenseNo ?? payload.tradeLicenseNumber
    ),
    IN_OLDHOLDERNAME: toNullableString(
      payload.oldHolderName ?? payload.oldLicenseHolderName
    ),

    IN_IDNUMBER: toNullableString(payload.idNumber ?? payload.applicantAadhaar),
    IN_APPLICANTNAME: toNullableString(payload.applicantName),
    IN_GENDER: mapCode(payload.gender, GENDER_MAP),
    IN_ADDRESS: toNullableString(payload.address ?? payload.applicantAddress),
    IN_ADDRESS_MR: toNullableString(
      payload.addressMr ?? payload.applicantAddressMr
    ),
    IN_MOBILENO: toNullableString(payload.mobileNumber ?? payload.mobile),
    IN_EMAIL: toNullableString(payload.email),

    IN_PARTNERCOUNT: rawPartnerCount ?? 0,
    IN_PARTNERNAMES: joinDynamicList(
      payload,
      "partnerNames",
      "partnerName_",
      rawPartnerCount
    ),
    IN_PARTNERAADHAARS: joinDynamicList(
      payload,
      "partnerAadhaars",
      "partnerAadhaar_",
      rawPartnerCount
    ),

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
