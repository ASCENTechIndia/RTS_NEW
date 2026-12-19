const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

// Convert Marathi digits into English digits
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

const normalizeDigits = (value) => {
  if (value === null || value === undefined) return value;

  return String(value).replace(/[०-९]/g, (digit) => {
    return DEVANAGARI_TO_ASCII[digit];
  });
};

const nullableString = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return String(value).trim();
};

const nvarchar = (value) => ({
  val: nullableString(value),
  type: oracledb.DB_TYPE_NVARCHAR,
});

const nullableNumber = (value, fieldName) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const normalized = normalizeDigits(value);
  const number = Number(normalized);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number`);
  }

  return number;
};

const required = (value, fieldName) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    throw new Error(`${fieldName} is required`);
  }

  return value;
};

const mapGender = (value) => {
  const gender = String(value || "")
    .trim()
    .toUpperCase();

  const map = {
    MALE: "M",
    M: "M",
    FEMALE: "F",
    F: "F",
    OTHER: "O",
    O: "O",
  };

  return required(map[gender], "Valid gender");
};

const mapBuildingUsage = (value) => {
  const usage = String(value || "")
    .trim()
    .toUpperCase();

  const map = {
    RESIDENTIAL: "R",
    R: "R",
    COMMERCIAL: "C",
    C: "C",
  };

  return required(map[usage], "Valid building usage");
};

const mapDeclaration = (value) => {
  const declaration = String(value).trim().toUpperCase();

  if (value === true || ["Y", "YES", "TRUE"].includes(declaration)) {
    return "Y";
  }

  if (value === false || ["N", "NO", "FALSE"].includes(declaration)) {
    return "N";
  }

  throw new Error("Declaration must be accepted");
};

const insertDrainageConnectionApplication = async (payload) => {
  // Aadhaar validation
  const aadhaarNumber = normalizeDigits(
    required(payload.aadhaarNumber ?? payload.ownerAadhaar, "Aadhaar number"),
  );

  if (!/^[0-9]{12}$/.test(String(aadhaarNumber))) {
    throw new Error("Aadhaar number must contain exactly 12 digits");
  }

  // Mobile validation
  const mobileNumber = nullableNumber(
    required(payload.mobileNumber, "Mobile number"),
    "Mobile number",
  );

  if (!/^[0-9]{10}$/.test(String(mobileNumber))) {
    throw new Error("Mobile number must contain exactly 10 digits");
  }

  // Oracle procedure binds
  const binds = {
    IN_ULBID: {
      val: nullableNumber(
        required(payload.ulbId ?? payload.ulbid, "ULB ID"),
        "ULB ID",
      ),
      type: oracledb.NUMBER,
    },

    IN_USERID: {
      val: nullableNumber(
        required(payload.userId ?? payload.submittedBy, "User ID"),
        "User ID",
      ),
      type: oracledb.NUMBER,
    },

    IN_SERVICEID: {
      val: nullableNumber(
        required(payload.serviceId ?? payload.serviceid, "Service ID"),
        "Service ID",
      ),
      type: oracledb.NUMBER,
    },

    IN_AADHAARNO: {
      val: String(aadhaarNumber),
      type: oracledb.STRING,
    },

    IN_GENDER: {
      val: mapGender(payload.gender),
      type: oracledb.STRING,
    },

    IN_OWNERNAME: {
      val: required(payload.ownerName, "Owner name"),
      type: oracledb.STRING,
    },

    IN_OWNERNAME_MAR: nvarchar(payload.ownerNameMr),

    IN_MOBILENO: {
      val: mobileNumber,
      type: oracledb.NUMBER,
    },

    IN_EMAILID: {
      val: nullableString(payload.email),
      type: oracledb.STRING,
    },

    IN_EMAILID_MAR: nvarchar(payload.emailMr),

    IN_APPROVALNO: {
      val: nullableString(payload.approvalNumber),
      type: oracledb.STRING,
    },

    IN_APPROVALNO_MAR: nvarchar(payload.approvalNumberMr),

    IN_PROPERTYTAXNO: {
      val: required(payload.propertyTaxNumber, "Property tax number"),
      type: oracledb.STRING,
    },

    IN_PROPERTYTAXNO_MAR: nvarchar(payload.propertyTaxNumberMr),

    IN_BUILDINGUSAGE: {
      val: mapBuildingUsage(payload.buildingUsage),
      type: oracledb.STRING,
    },

    IN_PLUMBERNO: {
      val: nullableString(payload.plumberNumber),
      type: oracledb.STRING,
    },

    IN_PLUMBERNO_MAR: nvarchar(payload.plumberNumberMr),

    IN_ADDRESS: {
      val: required(payload.address, "Address"),
      type: oracledb.STRING,
    },

    IN_ADDRESS_MAR: nvarchar(payload.addressMr),

    IN_DIAMETER: {
      val: nullableNumber(required(payload.diameter, "Diameter"), "Diameter"),
      type: oracledb.NUMBER,
    },

    IN_DECLARATION: {
      val: mapDeclaration(payload.declaration),
      type: oracledb.STRING,
    },

    IN_IPADDRESS: {
      val: nullableString(payload.ipAddress) || "127.0.0.1",
      type: oracledb.STRING,
    },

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
      maxSize: 100,
    },

    OUT_APPLID: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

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

  const result = await executeProcedure({
    sql,
    binds,
  });

  console.log("DRAINAGE PROCEDURE RESULT:", JSON.stringify(result, null, 2));

  if (!result || result.success !== true) {
    throw new Error(
      `Drainage procedure failed: ${
        result?.error || "Unknown Oracle execution error"
      }`,
    );
  }

  const outBinds = result.outBinds || {};

  console.log("DRAINAGE OUT BINDS:", JSON.stringify(outBinds, null, 2));

  return outBinds;
};

module.exports = {
  insertDrainageConnectionApplication,
};
