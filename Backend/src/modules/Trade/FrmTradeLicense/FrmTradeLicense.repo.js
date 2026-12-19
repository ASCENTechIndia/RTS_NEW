
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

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

const APP_TYPE_MAP = {
  "NEW TRADE LICENSE": 1,
  NEW: 1,
  "RENEWAL OF TRADE LICENSE": 2,
  RENEWAL: 2,
};

const GENDER_MAP = {
  MALE: 1,
  M: 1,
  FEMALE: 2,
  F: 2,
  OTHER: 3,
  O: 3,
};

const BUSINESS_TYPE_MAP = {
  PROPRIETORSHIP: 1,
  PROPRIETOR: 1,
  PARTNERSHIP: 2,
  COMPANY: 3,
  OTHER: 4,
};

const SPACE_TYPE_MAP = {
  SHED: 1,
  SHOP: 2,
  GODOWN: 3,
  OTHER: 4,
};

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

  const rawPartnerCount = toNullableNumber(
    payload.partnerCount ?? payload.numberOfPartners
  );
  const appType = mapCode(
    payload.appType ?? payload.applicationType,
    APP_TYPE_MAP
  );
  const businessType = mapCode(payload.businessType, BUSINESS_TYPE_MAP);
  const supportsPartners = businessType === 2 || businessType === 3;
  const effectivePartnerCount = supportsPartners ? (rawPartnerCount ?? 0) : 0;

  const binds = {
    IN_APPNO: toNullableString(payload.appNo ?? payload.applicationNumber),
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    IN_CORPID: toNullableNumber(payload.corpId ?? payload.corpid ?? 0),
    IN_USERID: toNullableNumber(payload.userId ?? payload.submittedBy ?? 0),
    IN_APPTYPE: appType,

    IN_IDNUMBER: toNullableString(payload.idNumber ?? payload.applicantAadhaar),
    IN_GENDER: mapCode(payload.gender, GENDER_MAP),
    IN_MOBILENO: toNullableString(payload.mobileNumber ?? payload.mobile),
    IN_ADDRESS: toNullableString(payload.address),
    IN_ADDRESS_MR: toNullableString(payload.addressMr),
    IN_EMAIL: toNullableString(payload.email),

    IN_BUSINESSNAME: toNullableString(payload.businessName),
    IN_BUSINESSNAME_MR: toNullableString(payload.businessNameMr),
    IN_BUSINESSDETAILS: toNullableString(
      payload.businessDetails ?? payload.businessNature
    ),
    IN_BUSINESSDETAILS_MR: toNullableString(
      payload.businessDetailsMr ?? payload.businessNatureMr
    ),
    IN_BUSINESSTYPE: businessType,
    IN_OTHERBUSINESSTYPE:
      businessType === 4
        ? toNullableString(payload.otherBusinessType ?? payload.businessTypeOther)
        : null,
    IN_SPACETYPE: mapCode(payload.spaceType, SPACE_TYPE_MAP),
    IN_OTHERSPACETYPE: toNullableString(
      payload.otherSpaceType ?? payload.spaceTypeOther
    ),

    IN_LENGTH: toNullableNumber(payload.length),
    IN_LENGTHUNIT: toNullableString(payload.lengthUnit),
    IN_WIDTH: toNullableNumber(payload.width),
    IN_WIDTHUNIT: toNullableString(payload.widthUnit),
    IN_HEIGHT: toNullableNumber(payload.height),
    IN_HEIGHTUNIT: toNullableString(payload.heightUnit),
    IN_PROPERTYTAXNO: toNullableString(
      payload.propertyTaxNo ?? payload.propertyTaxNumber
    ),
    IN_PREMISESADDRESS: toNullableString(
      payload.premisesAddress ?? payload.businessPremisesAddress
    ),
    IN_PREMISESADDRESS_MR: toNullableString(
      payload.premisesAddressMr ?? payload.businessPremisesAddressMr
    ),

    IN_PARTNERCOUNT: effectivePartnerCount,
    IN_PARTNERNAMES: supportsPartners
      ? joinDynamicList(payload, "partnerNames", "partnerName_", effectivePartnerCount)
      : null,
    IN_PARTNERIDS: supportsPartners
      ? joinDynamicList(payload, "partnerIds", "partnerAadhaar_", effectivePartnerCount)
      : null,
    IN_PARTNERNAMES_MR: supportsPartners
      ? joinDynamicList(payload, "partnerNamesMr", "partnerNameMr_", effectivePartnerCount)
      : null,

    IN_EXISTINGLICENSENO:
      appType === 2
        ? toNullableString(payload.existingLicenseNo ?? payload.existingLicenseNumber)
        : null,
    IN_EXISTINGEXPIRYDATE:
      appType === 2
        ? toOracleDate(payload.existingExpiryDate ?? payload.existingLicenseExpiryDate)
        : null,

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

  const result = await executeProcedure({ sql, binds });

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
