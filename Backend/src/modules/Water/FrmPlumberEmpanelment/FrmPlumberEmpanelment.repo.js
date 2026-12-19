
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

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

function toNullableString(value) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  return String(value).trim();
}

function toNvarchar(value) {
  const normalized = toNullableString(value);

  if (normalized === null) return null;

  return {
    val: normalized,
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

function requiredNumber(value, fieldName) {
  const number = toNullableNumber(value);

  if (number === null) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

async function insertPlumberEmpanelmentApplication(payload) {
  const sql = `
    BEGIN
      AORTS.AORTS_PLUMBEREMPANELMENT_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_IDTYPE,
        :IN_AADHAAR_MSID,
        :IN_GENDER,
        :IN_APPLICANTNAME,
        :IN_APPLICANTNAME_MAR,
        :IN_ADDRESS,
        :IN_ADDRESS_MAR,
        :IN_MOBILENO,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_TECHNICALQUAL,
        :IN_TECHNICALQUAL_MAR,
        :IN_QUALIFICATIONCERT,
        :IN_QUALIFICATIONCERT_MAR,
        :IN_WORKEXPERIENCE,
        :IN_WORKEXPERIENCE_MAR,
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
    IN_ULBID: requiredNumber(
      payload.ulbId ?? payload.ulbid,
      "ULB ID"
    ),

    IN_USERID: requiredNumber(
      payload.userId ?? payload.submittedBy,
      "User ID"
    ),

    IN_IDTYPE: requiredNumber(
      payload.idType,
      "ID Type"
    ),

    IN_AADHAAR_MSID: {
      val: toNullableString(
        payload.aadhaarMsid ??
        payload.aadhaarNumber ??
        payload.mahaSarathiId
      ),
      type: oracledb.STRING,
    },

    IN_GENDER: {
      val: mapGender(payload.gender),
      type: oracledb.STRING,
    },

    IN_APPLICANTNAME: {
      val: toNullableString(payload.applicantName),
      type: oracledb.STRING,
    },

    IN_APPLICANTNAME_MAR: toNvarchar(payload.applicantNameMr),

    IN_ADDRESS: {
      val: toNullableString(payload.address),
      type: oracledb.STRING,
    },

    IN_ADDRESS_MAR: toNvarchar(payload.addressMr),

    IN_MOBILENO: requiredNumber(
      payload.mobileNumber,
      "Mobile Number"
    ),

    IN_EMAILID: {
      val: toNullableString(payload.email),
      type: oracledb.STRING,
    },

    IN_EMAILID_MAR: toNvarchar(payload.emailMr),

    IN_TECHNICALQUAL: {
      val: toNullableString(payload.technicalQualification),
      type: oracledb.STRING,
    },

    IN_TECHNICALQUAL_MAR: toNvarchar(
      payload.technicalQualificationMr
    ),

    IN_QUALIFICATIONCERT: {
      val: toNullableString(payload.qualificationCertificate),
      type: oracledb.STRING,
    },

    IN_QUALIFICATIONCERT_MAR: toNvarchar(
      payload.qualificationCertificateMr
    ),

    IN_WORKEXPERIENCE: {
      val: toNullableString(payload.workExperience),
      type: oracledb.STRING,
    },

    IN_WORKEXPERIENCE_MAR: toNvarchar(
      payload.workExperienceMr
    ),

    IN_IPADDRESS: {
      val: toNullableString(payload.ipAddress) || "127.0.0.1",
      type: oracledb.STRING,
    },

    IN_SERVICEID: requiredNumber(
      payload.serviceId ?? payload.serviceid,
      "Service ID"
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

  console.log("PLUMBER EMPANELMENT PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Plumber Empanelment procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertPlumberEmpanelmentApplication,
};
