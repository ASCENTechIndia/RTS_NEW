
const oracledb = require("oracledb");
const { transliterate } = require("transliteration");
const { executeProcedure } = require("../../../db/procedureExecutor");

const DEVANAGARI_TO_ASCII = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const ID_TYPE_MAP = {
  AADHAAR: 1,
  A: 1,
  MAHASARATHI: 2,
  M: 2,
};

const CONN_USAGE_MAP = {
  RESIDENTIAL: 1,
  DOMESTIC: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  INSTITUTIONAL: 4,
  OTHER: 4,
};

const CONN_PURPOSE_MAP = {
  FIRST_TIME: 1,
  SIZE_CHANGE: 2,
  OTHER: 3,
};

// Convert Devanagari digits into English digits.
function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );
}

function requiredString(value, fieldName) {
  const normalized = value == null ? "" : String(value).trim();

  if (!normalized) {
    throw new Error(`${fieldName} is required`);
  }

  return normalized;
}

function nullableString(value) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  return String(value).trim();
}

// Transliterate Marathi text into ASCII for VARCHAR2 BYTE columns.
function normalizeMarathiForVarchar(
  value,
  maxBytes,
  fieldName,
  required = false
) {
  const original = nullableString(value);

  if (original === null) {
    if (required) {
      throw new Error(`${fieldName} is required`);
    }

    return null;
  }

  // First normalize Devanagari digits, then transliterate Marathi text.
  const normalizedDigits = normalizeDigits(original);

  const asciiText = transliterate(normalizedDigits).trim();

  const byteLength = Buffer.byteLength(asciiText, "utf8");

  if (byteLength > maxBytes) {
    throw new Error(
      `${fieldName} exceeds database limit of ${maxBytes} bytes. ` +
      `Current length: ${byteLength} bytes.`
    );
  }

  return asciiText;
}

function requiredNumber(value, fieldName) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) {
    throw new Error(`${fieldName} is required`);
  }

  const number = Number(normalized);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number`);
  }

  return number;
}

function mapCode(value, map, fieldName, fallback = undefined) {
  const normalized = requiredString(value, fieldName);

  const numericValue = Number(normalizeDigits(normalized));

  if (Number.isInteger(numericValue)) {
    return numericValue;
  }

  const mappedValue = map[normalized.toUpperCase()];

  if (mappedValue === undefined) {
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`Invalid ${fieldName}`);
  }

  return mappedValue;
}

function nvarchar(value, fieldName, required = false) {
  const normalized = nullableString(value);

  if (required && normalized === null) {
    throw new Error(`${fieldName} is required`);
  }

  return {
    val: normalized,
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function varchar(value) {
  return {
    val: nullableString(value),
    type: oracledb.STRING,
  };
}

function mapDeclaration(value) {
  if (value === true) return "Y";

  const normalized = String(value ?? "").trim().toUpperCase();

  if (["Y", "YES", "TRUE"].includes(normalized)) return "Y";

  if (["N", "NO", "FALSE"].includes(normalized)) return "N";

  throw new Error("Please accept the declaration");
}

async function insertNewWaterConnection(payload) {
  const idType = mapCode(
    payload.identificationType ?? payload.idType ?? "AADHAAR",
    ID_TYPE_MAP,
    "Identification Type"
  );

  const connUsage = mapCode(
    payload.connectionUsage,
    CONN_USAGE_MAP,
    "Connection Usage",
    CONN_USAGE_MAP.OTHER
  );

  const connPurpose = mapCode(
    payload.connectionPurpose,
    CONN_PURPOSE_MAP,
    "Connection Purpose"
  );

  const connType =
    payload.connectionType !== undefined &&
    payload.connectionType !== null &&
    String(payload.connectionType).trim() !== ""
      ? requiredNumber(payload.connectionType, "Connection Type")
      : 1;

  const tapSize = requiredNumber(
    payload.tapSize,
    "Tap Size"
  );

  // Mobile number validation.
  const mobileString = normalizeDigits(
    requiredString(payload.mobileNumber, "Mobile Number")
  );

  if (!/^\d{10}$/.test(mobileString)) {
    throw new Error("Mobile Number must contain exactly 10 digits");
  }

  // Aadhaar validation.
  const aadhaar = normalizeDigits(
    requiredString(payload.ownerAadhaar, "Aadhaar Number")
  );

  if (!/^\d{12}$/.test(aadhaar)) {
    throw new Error("Aadhaar Number must contain exactly 12 digits");
  }

  const declarationAccepted = mapDeclaration(
    payload.declarationAccepted
  );

  if (declarationAccepted !== "Y") {
    throw new Error("Please accept the declaration");
  }

  // Prepare transliterated Marathi values.
  const aadhaarMr = normalizeMarathiForVarchar(
    payload.ownerAadhaarMr,
    50,
    "Aadhaar Marathi"
  );

  const ownerNameMr = normalizeMarathiForVarchar(
    payload.ownerNameMr,
    500,
    "Owner Name Marathi",
    true
  );

  const emailMr = normalizeMarathiForVarchar(
    payload.emailMr,
    200,
    "Email Marathi"
  );

  const mobileMr = normalizeMarathiForVarchar(
    payload.mobileNumberMr,
    20,
    "Mobile Marathi"
  );

  const propertyNumberMr = normalizeMarathiForVarchar(
    payload.propertyNumberMr,
    50,
    "Property Number Marathi"
  );

  const propertyAddressMr = normalizeMarathiForVarchar(
    payload.propertyAddressMr,
    500,
    "Property Address Marathi",
    true
  );

  const plumberNumberMr = normalizeMarathiForVarchar(
    payload.plumberNumberMr,
    50,
    "Plumber Number Marathi"
  );

  const sql = `
    BEGIN
      AORTS.AORTS_WATERCONNECTION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_IDTYPE,
        :IN_AADHAARNO,
        :IN_AADHAARNO_MAR,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_MOBILENO,
        :IN_MOBILENO_MAR,
        :IN_PROP_NO,
        :IN_PROP_NO_MAR,
        :IN_PROPADDRESS,
        :IN_PROPADDRESS_MAR,
        :IN_CONN_USAGE,
        :IN_CONN_PURPOSE,
        :IN_CONN_TYPE,
        :IN_TAPSIZE,
        :IN_PLBRENROL_NO,
        :IN_PLBRENROL_NO_MAR,
        :IN_DECLARATION_ACPT,
        :IN_IPADDRESS,
        :IN_SERVICEID,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const binds = {
    IN_ULBID: {
      val: requiredNumber(
        payload.ulbId ?? payload.ulbid ?? 3,
        "ULB ID"
      ),
      type: oracledb.NUMBER,
    },

    IN_USERID: {
      val: requiredString(
        payload.userId ?? payload.submittedBy,
        "User ID"
      ),
      type: oracledb.STRING,
    },

    IN_IDTYPE: {
      val: idType,
      type: oracledb.NUMBER,
    },

    IN_AADHAARNO: {
      val: aadhaar,
      type: oracledb.STRING,
    },

    // Procedure signature: NVARCHAR2
    IN_AADHAARNO_MAR: {
      val: aadhaarMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_OWNERNAME: {
      val: requiredString(payload.ownerName, "Owner Name"),
      type: oracledb.STRING,
    },

    // Procedure signature: NVARCHAR2
    IN_OWNERNAME_MAR: {
      val: ownerNameMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_EMAILID: varchar(payload.email),

    // Procedure signature: NVARCHAR2
    IN_EMAILID_MAR: {
      val: emailMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_MOBILENO: {
      val: Number(mobileString),
      type: oracledb.NUMBER,
    },

    // Procedure signature: VARCHAR2
    IN_MOBILENO_MAR: {
      val: mobileMr,
      type: oracledb.STRING,
    },

    IN_PROP_NO: {
      val: requiredString(
        payload.propertyNumber,
        "Property Number"
      ),
      type: oracledb.STRING,
    },

    // Procedure signature: NVARCHAR2
    IN_PROP_NO_MAR: {
      val: propertyNumberMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_PROPADDRESS: {
      val: requiredString(
        payload.propertyAddress,
        "Property Address"
      ),
      type: oracledb.STRING,
    },

    // Procedure signature: NVARCHAR2
    IN_PROPADDRESS_MAR: {
      val: propertyAddressMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_CONN_USAGE: {
      val: connUsage,
      type: oracledb.NUMBER,
    },

    IN_CONN_PURPOSE: {
      val: connPurpose,
      type: oracledb.NUMBER,
    },

    IN_CONN_TYPE: {
      val: connType,
      type: oracledb.NUMBER,
    },

    IN_TAPSIZE: {
      val: tapSize,
      type: oracledb.NUMBER,
    },

    IN_PLBRENROL_NO: {
      val: nullableString(payload.plumberNumber),
      type: oracledb.STRING,
    },

    // Procedure signature: NVARCHAR2
    IN_PLBRENROL_NO_MAR: {
      val: plumberNumberMr,
      type: oracledb.DB_TYPE_NVARCHAR,
    },

    IN_DECLARATION_ACPT: {
      val: declarationAccepted,
      type: oracledb.STRING,
    },

    IN_IPADDRESS: {
      val: nullableString(payload.ipAddress) || "127.0.0.1",
      type: oracledb.STRING,
    },

    IN_SERVICEID: {
      val: requiredNumber(
        payload.serviceId ?? payload.serviceid ?? 926,
        "Service ID"
      ),
      type: oracledb.NUMBER,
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
      maxSize: 500,
    },

    OUT_APPLID: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  console.log("NEW WATER CONNECTION PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedure({ sql, binds });

  if (!result || result.success !== true) {
    throw new Error(
      result?.error ||
      "New Water Connection procedure execution failed"
    );
  }

  return result.outBinds || {};
}

module.exports = {
  insertNewWaterConnection,
};
