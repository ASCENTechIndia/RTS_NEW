
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

const DEVANAGARI_TO_ASCII = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );
}

function nullableString(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return String(value).trim();
}

function requiredString(value, fieldName) {
  const normalized = nullableString(value);

  if (normalized === null) {
    throw new Error(`${fieldName} is required`);
  }

  return normalized;
}

function requiredNumericString(value, fieldName) {
  const normalized = normalizeDigits(
    requiredString(value, fieldName)
  );

  if (!/^\d+$/.test(normalized)) {
    throw new Error(`${fieldName} must contain only digits`);
  }

  return normalized;
}

function nullableNumber(value, fieldName) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const normalized = normalizeDigits(value).trim();
  const number = Number(normalized);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number`);
  }

  return number;
}

function requiredNumber(value, fieldName) {
  const number = nullableNumber(value, fieldName);

  if (number === null) {
    throw new Error(`${fieldName} is required`);
  }

  return number;
}

function stringBind(value) {
  return {
    val: nullableString(value),
    type: oracledb.STRING,
  };
}

function nvarchar(value) {
  return {
    val: nullableString(value),
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function toOracleDate(value, fieldName, required = false) {
  const normalized = nullableString(value);

  if (normalized === null) {
    if (required) {
      throw new Error(`${fieldName} is required`);
    }

    return {
      val: null,
      type: oracledb.DATE,
    };
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);

  if (!match) {
    throw new Error(`${fieldName} must be in YYYY-MM-DD format`);
  }

  const [, year, month, day] = match;

  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day))
  );

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    throw new Error(`${fieldName} is not a valid date`);
  }

  return {
    val: date,
    type: oracledb.DATE,
  };
}

function mapGender(value) {
  const gender = String(value || "").trim().toUpperCase();

  const genderMap = {
    MALE: "M",
    M: "M",
    FEMALE: "F",
    F: "F",
    OTHER: "O",
    O: "O",
  };

  const result = genderMap[gender];

  if (!result) {
    throw new Error("Please select a valid gender");
  }

  return result;
}

function mapDeclaration(value) {
  if (value === true) return "Y";
  if (value === false) return "N";

  const normalized = String(value ?? "").trim().toUpperCase();

  if (["Y", "YES", "TRUE"].includes(normalized)) return "Y";
  if (["N", "NO", "FALSE"].includes(normalized)) return "N";

  throw new Error("Invalid declaration value");
}

async function insertWaterDisconnection(payload) {
  const disconnectionType = requiredString(
    payload.disconnectionType,
    "Disconnection Type"
  ).toUpperCase();

  if (!["TEMPORARY", "PERMANENT"].includes(disconnectionType)) {
    throw new Error("Disconnection Type must be Temporary or Permanent");
  }

  const startDate = toOracleDate(
    payload.disconnectionStartDate,
    "Start Date",
    true
  );

  const endDate = toOracleDate(
    payload.disconnectionEndDate,
    "End Date",
    disconnectionType === "TEMPORARY"
  );

  if (
    startDate.val &&
    endDate.val &&
    endDate.val < startDate.val
  ) {
    throw new Error("End Date cannot be earlier than Start Date");
  }

  if (
    disconnectionType === "PERMANENT" &&
    endDate.val !== null
  ) {
    throw new Error("End Date must be empty for Permanent disconnection");
  }

  const mobileString = requiredNumericString(
    payload.mobile,
    "Mobile Number"
  );

  if (!/^\d{10}$/.test(mobileString)) {
    throw new Error("Mobile Number must be exactly 10 digits");
  }

  const mobile = Number(mobileString);

  const aadhaar = requiredNumericString(
    payload.ownerAadhaar,
    "Aadhaar Number"
  );

  if (!/^\d{12}$/.test(aadhaar)) {
    throw new Error("Aadhaar Number must be exactly 12 digits");
  }

  const declaration = mapDeclaration(payload.declarationAccepted);

  if (declaration !== "Y") {
    throw new Error("Please accept the declaration");
  }

  const sql = `
    BEGIN
      AORTS.AORTS_WATERDISCONNECTION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_AADHAARNO,
        :IN_GENDER,
        :IN_OWNERNAME,
        :IN_OWNERNAME_MAR,
        :IN_MOBILENO,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_CONNECTIONNO,
        :IN_CONNECTIONNO_MAR,
        :IN_PROPERTYNO,
        :IN_PROPERTYNO_MAR,
        :IN_ADDRESS,
        :IN_ADDRESS_MAR,
        :IN_DISCONNECTIONTYPE,
        :IN_STARTDATE,
        :IN_ENDDATE,
        :IN_PLUMBERNO,
        :IN_PLUMBERNO_MAR,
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
      val: requiredNumber(payload.ulbId ?? payload.ulbid, "ULB ID"),
      type: oracledb.NUMBER,
    },

    IN_USERID: {
      val: requiredNumericString(
        payload.userId ?? payload.submittedBy,
        "User ID"
      ),
      type: oracledb.STRING,
    },

    IN_AADHAARNO: {
      val: aadhaar,
      type: oracledb.STRING,
    },

    IN_GENDER: {
      val: mapGender(payload.gender),
      type: oracledb.STRING,
    },

    IN_OWNERNAME: {
      val: requiredString(payload.ownerName, "Owner Name"),
      type: oracledb.STRING,
    },

    IN_OWNERNAME_MAR: nvarchar(
      requiredString(payload.ownerNameMr, "Owner Name Marathi")
    ),

    IN_MOBILENO: {
      val: mobile,
      type: oracledb.NUMBER,
    },

    IN_EMAILID: stringBind(payload.email),

    IN_EMAILID_MAR: nvarchar(payload.emailMr),

    IN_CONNECTIONNO: {
      val: requiredString(
        payload.waterConnectionNumber,
        "Water Connection Number"
      ),
      type: oracledb.STRING,
    },

    IN_CONNECTIONNO_MAR: nvarchar(payload.waterConnectionNumberMr),

    IN_PROPERTYNO: stringBind(payload.propertyNumber),

    IN_PROPERTYNO_MAR: nvarchar(payload.propertyNumberMr),

    IN_ADDRESS: {
      val: requiredString(payload.propertyAddress, "Property Address"),
      type: oracledb.STRING,
    },

    IN_ADDRESS_MAR: nvarchar(
      requiredString(payload.propertyAddressMr, "Property Address Marathi")
    ),

    IN_DISCONNECTIONTYPE: {
      val: disconnectionType === "TEMPORARY" ? "Temporary" : "Permanent",
      type: oracledb.STRING,
    },

    IN_STARTDATE: startDate,

    IN_ENDDATE: endDate,

    IN_PLUMBERNO: stringBind(payload.plumberNumber),

    IN_PLUMBERNO_MAR: nvarchar(payload.plumberNumberMr),

    IN_DECLARATION_ACPT: {
      val: declaration,
      type: oracledb.STRING,
    },

    IN_IPADDRESS: {
      val: nullableString(payload.ipAddress) || "127.0.0.1",
      type: oracledb.STRING,
    },

    IN_SERVICEID: {
      val: requiredNumber(
        payload.serviceId ?? payload.serviceid ?? 928,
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

  console.log("WATER DISCONNECTION PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedure({ sql, binds });

  if (!result || result.success !== true) {
    throw new Error(
      result?.error || "Water Disconnection procedure execution failed"
    );
  }

  return result.outBinds || {};
}

module.exports = {
  insertWaterDisconnection,
};
