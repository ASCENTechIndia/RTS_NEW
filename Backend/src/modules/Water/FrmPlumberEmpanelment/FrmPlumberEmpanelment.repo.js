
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

function toNullableString(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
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

function toOracleDate(value) {
  if (!value) return null;

  // Supports YYYY-MM-DD and ISO date strings.
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid declarationDate. Use YYYY-MM-DD format.");
  }

  return date;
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
        :IN_AADHAARMOBILE,
        :IN_OTP_REFNO,
        :IN_DECLARATION_ACPT,
        :IN_PLACE,
        :IN_PLACE_MAR,
        :IN_DECLARATIONDATE,
        :IN_SIGNATURE,
        :IN_SIGNATURE_MAR,
        :IN_IPADDRESS,
        :IN_SERVICEID,
        :OUT_ERRCODE,
        :OUT_ERRMSG,
        :OUT_APPLINO,
        :OUT_APPLID
      );
    END;
  `;

  const rawId = toNullableString(
    payload.aadhaarMsid ??
      payload.aadhaarNumber ??
      payload.mahaSarathiId ??
      payload.aadhaarOrMahaSarathi
  );
  const inferredIdType = rawId && /^\d{12}$/.test(normalizeDigits(rawId)) ? 1 : 2;

  const binds = {
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    IN_USERID: toNullableNumber(payload.userId ?? payload.submittedBy),
    IN_IDTYPE: toNullableNumber(payload.idType) ?? inferredIdType,
    IN_AADHAAR_MSID: rawId,
    IN_GENDER: mapGender(payload.gender),
    IN_APPLICANTNAME: toNullableString(
      payload.applicantName ?? payload.applicantFullName
    ),
    IN_APPLICANTNAME_MAR: toNvarchar(
      payload.applicantNameMr ?? payload.applicantFullNameMr
    ),
    IN_ADDRESS: toNullableString(payload.address),
    IN_ADDRESS_MAR: toNvarchar(payload.addressMr),
    IN_MOBILENO: toNullableNumber(payload.mobileNumber ?? payload.mobile),
    IN_EMAILID: toNullableString(payload.email),
    IN_EMAILID_MAR: toNvarchar(payload.emailMr),
    IN_TECHNICALQUAL: toNullableString(payload.technicalQualification),
    IN_TECHNICALQUAL_MAR: toNvarchar(
      payload.technicalQualificationMr
    ),
    IN_QUALIFICATIONCERT: toNullableString(
      payload.qualificationCertificate
    ),
    IN_QUALIFICATIONCERT_MAR: toNvarchar(
      payload.qualificationCertificateMr
    ),
    IN_WORKEXPERIENCE: toNullableString(payload.workExperience),
    IN_WORKEXPERIENCE_MAR: toNvarchar(payload.workExperienceMr),
    IN_AADHAARMOBILE: toNullableNumber(
      payload.aadhaarMobile ?? payload.aadhaarLinkedMobile
    ),
    IN_OTP_REFNO: toNullableString(
      payload.otpReferenceNumber ?? payload.otp
    ),
    IN_DECLARATION_ACPT: mapDeclaration(
      payload.declarationAccepted ?? payload.applicantAcceptance
    ),
    IN_PLACE: toNullableString(payload.place),
    IN_PLACE_MAR: toNvarchar(payload.placeMr),
    IN_DECLARATIONDATE: toOracleDate(payload.declarationDate),
    IN_SIGNATURE: toNullableString(
      payload.signature ?? payload.applicantSignature
    ),
    IN_SIGNATURE_MAR: toNvarchar(
      payload.signatureMr ?? payload.applicantSignatureMr
    ),
    IN_IPADDRESS: toNullableString(payload.ipAddress) || "127.0.0.1",
    IN_SERVICEID: toNullableNumber(
      payload.serviceId ?? payload.serviceid ?? 5009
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
    ["IN_IDTYPE", binds.IN_IDTYPE],
    ["IN_MOBILENO", binds.IN_MOBILENO],
    ["IN_AADHAARMOBILE", binds.IN_AADHAARMOBILE],
    ["IN_SERVICEID", binds.IN_SERVICEID],
  ];

  const missingNumber = requiredNumbers.find(
    ([, value]) => value === null
  );

  if (missingNumber) {
    throw new Error(`${missingNumber[0]} must be a valid number.`);
  }

  console.log("PLUMBER EMPANELMENT PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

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
