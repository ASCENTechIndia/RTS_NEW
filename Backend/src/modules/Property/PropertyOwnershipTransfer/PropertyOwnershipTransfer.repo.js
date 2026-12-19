const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

// Confirm these codes with your database master tables.
const ID_TYPE_MAP = {
  AADHAAR: 1,
  A: 1,
  "1": 1,
  MAHASARATHI: 2,
  M: 2,
  "2": 2,
};

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

// These codes are based on the procedure's IN_TRANSFERTYPE validation.
// Confirm each label-to-code mapping with your transfer-type master.
const TRANSFER_TYPE_MAP = {
  SALE: 66,
  INHERITANCE: 68,
  GIFT: 126,
  OTHER: 87,
  "66": 66,
  "68": 68,
  "126": 126,
  "87": 87,
};

const USAGE_MAP = {
  RESIDENTIAL: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  "MIXED USE": 4,
  MIXED: 4,
  OTHER: 5,
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
};

const WATER_TYPE_MAP = {
  RESIDENTIAL: 1,
  DOMESTIC: 1,
  COMMERCIAL: 2,
  INDUSTRIAL: 3,
  OTHER: 3,
  "1": 1,
  "2": 2,
  "3": 3,
};

function toNullableString(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return String(value).trim();
}

function toNullableNumber(value, fieldName = "Numeric field") {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

function toNullableNvarchar(value) {
  const stringValue = toNullableString(value);

  if (stringValue === null) {
    return null;
  }

  return {
    val: stringValue,
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function mapCode(value, map, fieldName) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const key = String(value).trim().toUpperCase();
  const mappedValue = map[key];

  if (mappedValue === undefined) {
    throw new Error(`Invalid ${fieldName}: ${value}`);
  }

  return mappedValue;
}

function requireValue(name, value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error(`${name} is required.`);
  }
}

async function insertPropertyOwnershipTransfer(payload) {
  const idType = mapCode(
    payload.identificationType,
    ID_TYPE_MAP,
    "Identification Type"
  );

  const transferType = mapCode(
    payload.transferType,
    TRANSFER_TYPE_MAP,
    "Transfer Type"
  );

  const usage = mapCode(
    payload.usageId ?? payload.propertyUsage,
    USAGE_MAP,
    "Property Usage"
  );

  const waterType = mapCode(
    payload.waterTypeId ?? payload.waterConnectionType,
    WATER_TYPE_MAP,
    "Water Connection Type"
  );

  const zoneId = toNullableNumber(
    payload.zoneId,
    "Zone ID"
  );

  const gender =
  GENDER_MAP[String(payload.gender || "").trim().toUpperCase()] || null;

  const binds = {
    in_ulbid: toNullableNumber(payload.ulbId ?? payload.ulbid, "ULB ID"),
    in_corpid: toNullableNumber(payload.corpId ?? payload.corpid, "Corporation ID"),

    // Procedure uses TO_NUMBER(in_UserId), so send a numeric string.
    in_UserId: toNullableString(payload.userId ?? payload.submittedBy),

    in_serviceid: toNullableNumber(
      payload.serviceId ?? payload.serviceid,
      "Service ID"
    ),

    // Procedure datatype is NUMBER.
    in_IDTYPE: idType,
    in_IDNUMBER: toNullableString(payload.ownerId),

    // Procedure has only FNAME and FNAME_MR.
    // It does not have middle-name or last-name parameters.
    in_FNAME: toNullableString(payload.ownerName),
    in_FNAME_MR: toNullableNvarchar(payload.ownerNameMr),

    in_GENDER: toNullableString(payload.gender)?.toUpperCase(),

    // Both mobile fields are VARCHAR2 in Oracle.
    in_MOBILENO: toNullableString(payload.mobileNumber),
    in_EMAIL: toNullableString(payload.email),

    in_TAXNO: toNullableString(payload.propertyTaxNumber),
    in_EXISTOWNER: toNullableString(payload.existingOwnerName),
    in_EXISTOWNER_MR: toNullableNvarchar(payload.existingOwnerNameMr),
in_GENDER: gender,
    in_TRANSFERTYPE: transferType,
    in_REGNO: toNullableString(payload.registrationNumber),
    in_TAXDUES: toNullableNumber(payload.existingDues, "Existing Dues"),

    in_PREVIDNO: toNullableString(payload.previousOwnerId),
    in_PREVMOBILE: toNullableString(payload.previousOwnerMobile),
    in_PREVEMAIL: toNullableString(payload.previousOwnerEmail),

    in_ZONEID: zoneId,
    in_ZONENAME: toNullableString(payload.zoneName ?? payload.zoneOffice),
    in_ZONENAME_MR: toNullableNvarchar(
      payload.zoneNameMr ?? payload.zoneOfficeMr
    ),

    in_USAGE: usage,

    in_ADDRESS: toNullableString(payload.propertyAddress),
    in_ADDRESS_MR: toNullableNvarchar(payload.propertyAddressMr),

    in_PINCODE: toNullableString(payload.pinCode),
    in_LANDMARK: toNullableString(payload.landmark),
    in_LANDMARK_MR: toNullableNvarchar(payload.landmarkMr),
    in_CITYSURVEYNO: toNullableString(payload.citySurveyNumber),

    in_LATITUDE: toNullableNumber(payload.latitude, "Latitude"),
    in_LONGITUDE: toNullableNumber(payload.longitude, "Longitude"),

    in_ELECCONSNO: toNullableString(payload.electricityConsumerNumber),
    in_WATERCONSNO: toNullableString(payload.waterConsumerNumber),
    in_WATERTYPE: waterType,

    in_IPADDRESS: toNullableString(payload.ipAddress ?? "127.0.0.1"),

    out_errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },
    out_AppliNo: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },
    out_Applid: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  const requiredFields = [
    ["ULB ID", binds.in_ulbid],
    ["User ID", binds.in_UserId],
    ["Service ID", binds.in_serviceid],
    ["Identification Type", binds.in_IDTYPE],
    ["Owner ID", binds.in_IDNUMBER],
    ["Owner Name", binds.in_FNAME],
    ["Gender", binds.in_GENDER],
    ["Mobile Number", binds.in_MOBILENO],
    ["Property Tax Number", binds.in_TAXNO],
    ["Transfer Type", binds.in_TRANSFERTYPE],
    ["Registration Number", binds.in_REGNO],
    ["Previous Owner ID", binds.in_PREVIDNO],
    ["Previous Owner Mobile", binds.in_PREVMOBILE],
    ["Zone ID", binds.in_ZONEID],
    ["Property Usage", binds.in_USAGE],
    ["Property Address", binds.in_ADDRESS],
    ["Property Address Marathi", binds.in_ADDRESS_MR],
    ["PIN Code", binds.in_PINCODE],
    ["Latitude", binds.in_LATITUDE],
    ["Longitude", binds.in_LONGITUDE],
    ["Water Consumer Number", binds.in_WATERCONSNO],
    ["Water Connection Type", binds.in_WATERTYPE],
  ];

  for (const [name, value] of requiredFields) {
    requireValue(name, value);
  }

 if (!["M", "F", "O"].includes(binds.in_GENDER)) {
  throw new Error("Invalid Gender. Allowed values are M, F or O.");
}

  if (!/^\d+$/.test(binds.in_UserId)) {
    throw new Error("User ID must contain numeric digits.");
  }

  if (!/^[6-9]\d{9}$/.test(binds.in_MOBILENO)) {
    throw new Error("Please provide a valid 10-digit mobile number.");
  }

  if (!/^[6-9]\d{9}$/.test(binds.in_PREVMOBILE)) {
    throw new Error("Please provide a valid 10-digit previous owner mobile number.");
  }

  if (!/^\d{6}$/.test(binds.in_PINCODE)) {
    throw new Error("Please provide a valid 6-digit PIN Code.");
  }

  const sql = `
    BEGIN
      aorts_OWNERSHIP_TRANSFER_INS(
        :in_ulbid,
        :in_corpid,
        :in_UserId,
        :in_serviceid,
        :in_IDTYPE,
        :in_IDNUMBER,
        :in_FNAME,
        :in_FNAME_MR,
        :in_GENDER,
        :in_MOBILENO,
        :in_EMAIL,
        :in_TAXNO,
        :in_EXISTOWNER,
        :in_EXISTOWNER_MR,
        :in_TRANSFERTYPE,
        :in_REGNO,
        :in_TAXDUES,
        :in_PREVIDNO,
        :in_PREVMOBILE,
        :in_PREVEMAIL,
        :in_ZONEID,
        :in_ZONENAME,
        :in_ZONENAME_MR,
        :in_USAGE,
        :in_ADDRESS,
        :in_ADDRESS_MR,
        :in_PINCODE,
        :in_LANDMARK,
        :in_LANDMARK_MR,
        :in_CITYSURVEYNO,
        :in_LATITUDE,
        :in_LONGITUDE,
        :in_ELECCONSNO,
        :in_WATERCONSNO,
        :in_WATERTYPE,
        :in_IPADDRESS,
        :out_errcode,
        :out_ErrMsg,
        :out_AppliNo,
        :out_Applid
      );
    END;
  `;

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(result.error || "Ownership Transfer procedure execution failed.");
  }

  const outBinds = result.outBinds || {};
  const errorCode = Number(outBinds.out_errcode);

  if (errorCode !== 9999) {
    throw new Error(
      outBinds.out_ErrMsg ||
      `Ownership Transfer procedure failed. Oracle error code: ${errorCode}`
    );
  }

  return outBinds;
}

module.exports = {
  insertPropertyOwnershipTransfer,
};