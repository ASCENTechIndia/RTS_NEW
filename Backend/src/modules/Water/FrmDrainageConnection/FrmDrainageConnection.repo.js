
const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

const DEVANAGARI_TO_ASCII = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );
}

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

function toNvarchar(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return {
    val: String(value),
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function mapGender(value) {
  const genderMap = {
    MALE: "M",
    M: "M",
    FEMALE: "F",
    F: "F",
    OTHER: "O",
    O: "O",
  };

  return genderMap[String(value || "").trim().toUpperCase()] || null;
}

function mapBuildingUsage(value) {
  const usageMap = {
    RESIDENTIAL: "R",
    R: "R",
    COMMERCIAL: "C",
    C: "C",
  };

  return usageMap[String(value || "").trim().toUpperCase()] || null;
}

function mapDeclaration(value) {
  const normalized = String(value ?? "").trim().toUpperCase();

  if (value === true || ["Y", "YES", "TRUE"].includes(normalized)) {
    return "Y";
  }

  if (value === false || ["N", "NO", "FALSE"].includes(normalized)) {
    return "N";
  }

  return null;
}

async function insertDrainageConnectionApplication(payload) {
  const sql = `
    BEGIN
      AORTS.AORTS_DRAINAGECONNECTION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_SERVICEID,
        :IN_AADHAARNO,
        :IN_GENDER,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_MOBILENO,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_APPROVALNO,
        :IN_APPROVALNO_MAR,
        :IN_PROPERTYTAXNO,
        :IN_PROPERTYTAXNO_MAR,
        :IN_BUILDINGUSAGE,
        :IN_PLUMBERNO,
        :IN_PLUMBERNO_MAR,
        :IN_ADDRESS,
        :IN_ADDRESS_MAR,
        :IN_DIAMETER,
        :IN_DECLARATION,
        :IN_IPADDRESS,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const rawAadhaar = payload.aadhaarNumber ?? payload.ownerAadhaar;
  const rawAddress = payload.address ?? payload.drainageAddress;
  const rawAddressMr = payload.addressMr ?? payload.drainageAddressMr;

  const binds = {
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),

    // Procedure signature specifies NUMBER.
    IN_USERID: toNullableNumber(payload.userId ?? payload.submittedBy),

    IN_SERVICEID: toNullableNumber(
      payload.serviceId ?? payload.serviceid ?? 513
    ),

    IN_AADHAARNO: rawAadhaar ? normalizeDigits(rawAadhaar) : null,

    IN_GENDER: mapGender(payload.gender),

    IN_OWNERNAME: payload.ownerName || null,
    IN_OWNERNAME_MAR: toNvarchar(payload.ownerNameMr),

    IN_MOBILENO: toNullableNumber(payload.mobileNumber ?? payload.mobile),

    IN_EMAILID: payload.email || null,
    IN_EMAILID_MAR: toNvarchar(payload.emailMr),

    IN_APPROVALNO: payload.approvalNumber || null,
    IN_APPROVALNO_MAR: toNvarchar(payload.approvalNumberMr),

    IN_PROPERTYTAXNO: payload.propertyTaxNumber || null,
    IN_PROPERTYTAXNO_MAR: toNvarchar(payload.propertyTaxNumberMr),

    IN_BUILDINGUSAGE: mapBuildingUsage(payload.buildingUsage),

    IN_PLUMBERNO: payload.plumberNumber || null,
    IN_PLUMBERNO_MAR: toNvarchar(payload.plumberNumberMr),

    IN_ADDRESS: rawAddress || null,
    IN_ADDRESS_MAR: toNvarchar(rawAddressMr),

    IN_DIAMETER: toNullableNumber(
      payload.diameter ?? payload.connectionDiameter
    ),

    IN_DECLARATION: mapDeclaration(
      payload.declaration ?? payload.declarationAccepted
    ),

    IN_IPADDRESS: payload.ipAddress || "127.0.0.1",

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

  // Validate required numeric inputs before calling Oracle.
  const requiredNumbers = [
    ["IN_ULBID", binds.IN_ULBID],
    ["IN_USERID", binds.IN_USERID],
    ["IN_SERVICEID", binds.IN_SERVICEID],
    ["IN_MOBILENO", binds.IN_MOBILENO],
    ["IN_DIAMETER", binds.IN_DIAMETER],
  ];

  const missingNumber = requiredNumbers.find(
    ([, value]) => value === null
  );

  if (missingNumber) {
    throw new Error(`${missingNumber[0]} must be a valid number.`);
  }

  console.log("DRAINAGE CONNECTION PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Drainage Connection procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertDrainageConnectionApplication,
};
