
const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

// Frontend values -> Oracle NUMBER IDs
const ID_TYPE_MAP = {
  AADHAAR: 1,
  MAHASARATHI: 2,
};

const GENDER_MAP = {
  MALE: 1,
  FEMALE: 2,
  OTHER: 3,
};

const PURPOSE_MAP = {
  EXHIBITION: 1,
  FIRECRACKER_STALL: 2,
  FESTIVAL: 3,
  CULTURAL_PROGRAMME: 4,
  OTHER: 5,
};

const YES_NO_MAP = {
  YES: 1,
  NO: 2,
};

const FIRE_NOC_MAP = {
  ATTACHED: 1,
  NOT_AVAILABLE: 2,
  NOT_APPLICABLE: 3,
};

function mapNumber(value, mapping, fieldName) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const normalized = String(value).trim().toUpperCase();

  if (Object.prototype.hasOwnProperty.call(mapping, normalized)) {
    return mapping[normalized];
  }

  const numericValue = Number(value);

  if (Number.isInteger(numericValue)) {
    return numericValue;
  }

  throw new Error(`Invalid ${fieldName}: ${value}`);
}

function toNumber(value, fieldName, nullable = false) {
  if (value === undefined || value === null || String(value).trim() === "") {
    if (nullable) return null;
    throw new Error(`${fieldName} is required.`);
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

function toNullableDate(value, fieldName) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const dateString = String(value).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new Error(`${fieldName} must be in YYYY-MM-DD format.`);
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`${fieldName} is invalid.`);
  }

  return {
    val: parsed,
    type: oracledb.DATE,
  };
}

function varchar(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return String(value).trim();
}

async function insertMandapStallPermission(payload) {
  const onRoad = mapNumber(payload.onRoad, YES_NO_MAP, "On Road");

  const roadDigging = mapNumber(
    payload.roadDigging,
    YES_NO_MAP,
    "Road Digging"
  );

  const binds = {
    in_ulbid: {
      val: toNumber(payload.ulbId, "ULB ID"),
      type: oracledb.NUMBER,
    },

    in_corpid: {
      val: toNumber(payload.corpId, "Corporation ID"),
      type: oracledb.NUMBER,
    },

    in_serviceid: {
      val: toNumber(payload.serviceId, "Service ID"),
      type: oracledb.NUMBER,
    },

    // Procedure expects VARCHAR2
    in_userid: {
      val: varchar(payload.userId),
      type: oracledb.STRING,
    },

    in_idtype: {
      val: mapNumber(
        payload.identificationType,
        ID_TYPE_MAP,
        "Identification Type"
      ),
      type: oracledb.NUMBER,
    },

    in_idnumber: {
      val: varchar(payload.applicantId),
      type: oracledb.STRING,
    },

    in_gender: {
      val: mapNumber(payload.gender, GENDER_MAP, "Gender"),
      type: oracledb.NUMBER,
    },

    in_applicantname: {
      val: varchar(payload.applicantName),
      type: oracledb.STRING,
    },

    in_mobileno: {
      val: varchar(payload.mobile),
      type: oracledb.STRING,
    },

    in_email: {
      val: varchar(payload.email),
      type: oracledb.STRING,
    },

    in_address: {
      val: varchar(payload.mandapAddress),
      type: oracledb.STRING,
    },

    in_address_mr: {
      val: varchar(payload.mandapAddressMr),
      type: oracledb.STRING,
    },

    in_maplink: {
      val: varchar(payload.googleMapsLink),
      type: oracledb.STRING,
    },

    in_purpose: {
      val: mapNumber(payload.purpose, PURPOSE_MAP, "Purpose"),
      type: oracledb.NUMBER,
    },

    in_otherpurpose: {
      val: varchar(payload.otherPurpose),
      type: oracledb.STRING,
    },

    in_length: {
      val: toNumber(payload.length, "Length"),
      type: oracledb.NUMBER,
    },

    in_width: {
      val: toNumber(payload.width, "Width"),
      type: oracledb.NUMBER,
    },

    in_height: {
      val: toNumber(payload.height, "Height"),
      type: oracledb.NUMBER,
    },

    in_expectedpersons: {
      val: toNumber(payload.expectedPersons, "Expected Persons", true),
      type: oracledb.NUMBER,
    },

    in_startdate: toNullableDate(payload.startDate, "Start Date"),

    in_enddate: toNullableDate(payload.endDate, "End Date"),

    in_onroad: {
      val: onRoad,
      type: oracledb.NUMBER,
    },

    in_roadwidthpercent: {
      val:
        onRoad === 1
          ? toNumber(payload.roadOccupiedPercentage, "Road Width Percentage")
          : null,
      type: oracledb.NUMBER,
    },

    in_roaddigging: {
      val: roadDigging,
      type: oracledb.NUMBER,
    },

    in_diggingarea: {
      val:
        roadDigging === 1
          ? toNumber(payload.roadDiggingArea, "Road Digging Area")
          : null,
      type: oracledb.NUMBER,
    },

    in_flammable: {
      val: mapNumber(
        payload.flammableMaterials,
        YES_NO_MAP,
        "Flammable Materials"
      ),
      type: oracledb.NUMBER,
    },

    in_firenocstatus: {
      val: mapNumber(payload.fireNoc, FIRE_NOC_MAP, "Fire NOC Status"),
      type: oracledb.NUMBER,
    },

    out_errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    out_errmsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 4000,
    },

    out_applino: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    out_applid: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
  };

  // Required numeric values
  const requiredNumbers = [
    ["in_ulbid", binds.in_ulbid.val],
    ["in_corpid", binds.in_corpid.val],
    ["in_serviceid", binds.in_serviceid.val],
    ["in_idtype", binds.in_idtype.val],
    ["in_gender", binds.in_gender.val],
    ["in_purpose", binds.in_purpose.val],
    ["in_length", binds.in_length.val],
    ["in_width", binds.in_width.val],
    ["in_height", binds.in_height.val],
    ["in_onroad", binds.in_onroad.val],
    ["in_roaddigging", binds.in_roaddigging.val],
    ["in_flammable", binds.in_flammable.val],
    ["in_firenocstatus", binds.in_firenocstatus.val],
  ];

  const missingNumber = requiredNumbers.find(
    ([, value]) => value === null
  );

  if (missingNumber) {
    throw new Error(`${missingNumber[0]} is required and must be numeric.`);
  }

  // Required strings
  const requiredStrings = [
    ["in_userid", binds.in_userid.val],
    ["in_idnumber", binds.in_idnumber.val],
    ["in_applicantname", binds.in_applicantname.val],
    ["in_mobileno", binds.in_mobileno.val],
    ["in_address", binds.in_address.val],
    ["in_maplink", binds.in_maplink.val],
  ];

  const missingString = requiredStrings.find(
    ([, value]) => value === null
  );

  if (missingString) {
    throw new Error(`${missingString[0]} is required.`);
  }

  if (!/^\d+$/.test(binds.in_userid.val)) {
    throw new Error("User ID must contain numeric digits.");
  }

  if (![1, 2].includes(binds.in_idtype.val)) {
    throw new Error("Invalid identification type.");
  }

  if (![1, 2, 3].includes(binds.in_gender.val)) {
    throw new Error("Invalid gender.");
  }

  if (binds.in_purpose.val < 1 || binds.in_purpose.val > 5) {
    throw new Error("Invalid purpose.");
  }

  if (binds.in_purpose.val === 5 && !binds.in_otherpurpose.val) {
    throw new Error("Other purpose is required.");
  }

  if (binds.in_length.val <= 0 || binds.in_width.val <= 0 || binds.in_height.val <= 0) {
    throw new Error("Length, width and height must be greater than zero.");
  }

  if (binds.in_expectedpersons.val !== null) {
    if (
      !Number.isInteger(binds.in_expectedpersons.val) ||
      binds.in_expectedpersons.val < 0
    ) {
      throw new Error("Expected persons must be a non-negative whole number.");
    }
  }

  if (onRoad === 1) {
    const percentage = binds.in_roadwidthpercent.val;

    if (percentage === null || percentage <= 0 || percentage > 100) {
      throw new Error("Road width percentage must be between 1 and 100.");
    }
  }

  if (roadDigging === 1) {
    if (
      binds.in_diggingarea.val === null ||
      binds.in_diggingarea.val <= 0
    ) {
      throw new Error("Road digging area must be greater than zero.");
    }
  }

  // Validate date order
  const startDate = binds.in_startdate?.val;
  const endDate = binds.in_enddate?.val;

  if (!startDate || !endDate) {
    throw new Error("Start Date and End Date are required.");
  }

  if (startDate > endDate) {
    throw new Error("Start Date cannot be greater than End Date.");
  }

  // Do not log Aadhaar, mobile, or other personal data.
  console.log("MANDAP STALL PROCEDURE INPUT:", {
    in_ulbid: binds.in_ulbid.val,
    in_corpid: binds.in_corpid.val,
    in_serviceid: binds.in_serviceid.val,
    in_userid: "[REDACTED]",
    in_idtype: binds.in_idtype.val,
    in_idnumber: "[REDACTED]",
    in_gender: binds.in_gender.val,
    in_purpose: binds.in_purpose.val,
    in_startdate: startDate,
    in_enddate: endDate,
    in_onroad: onRoad,
    in_roaddigging: roadDigging,
  });

  const sql = `
    BEGIN
      AORTS.AORTS_MANDAPSTALL_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_userid,
        :in_idtype,
        :in_idnumber,
        :in_gender,
        :in_applicantname,
        :in_mobileno,
        :in_email,
        :in_address,
        :in_address_mr,
        :in_maplink,
        :in_purpose,
        :in_otherpurpose,
        :in_length,
        :in_width,
        :in_height,
        :in_expectedpersons,
        :in_startdate,
        :in_enddate,
        :in_onroad,
        :in_roadwidthpercent,
        :in_roaddigging,
        :in_diggingarea,
        :in_flammable,
        :in_firenocstatus,
        :out_errcode,
        :out_errmsg,
        :out_applino,
        :out_applid
      );
    END;
  `;

  const binds = {
    in_ulbid: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    in_corpid: toNullableNumber(payload.corpId ?? payload.corpid ?? 0),
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5007),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_IDTYPE: idType,
    in_IDNUMBER: payload.applicantId || null,
    in_GENDER: gender,
    in_APPLICANTNAME: payload.applicantName || null,
    in_MOBILENO: payload.mobile || null,
    in_EMAIL: payload.email || null,

    in_ADDRESS: payload.mandapAddress || null,
    in_ADDRESS_MR: payload.mandapAddressMr || null,
    in_MAPLINK: payload.googleMapsLink || null,
    in_PURPOSE: purpose,
    in_OTHERPURPOSE: payload.otherPurpose || null,
    in_LENGTH: toNullableNumber(payload.length),
    in_WIDTH: toNullableNumber(payload.width),
    in_HEIGHT: toNullableNumber(payload.height),
    in_EXPECTEDPERSONS: toNullableNumber(payload.expectedPersons),
    in_STARTDATE: toNullableDate(payload.startDate),
    in_ENDDATE: toNullableDate(payload.endDate),

    in_ONROAD: onRoad,
    in_ROADWIDTHPERCENT:
      onRoad === 1 ? toNullableNumber(payload.roadOccupiedPercentage) : null,
    in_ROADDIGGING: roadDigging,
    in_DIGGINGAREA:
      roadDigging === 1 ? toNullableNumber(payload.roadDiggingArea) : null,
    in_FLAMMABLE: flammable,
    in_FIRENOCSTATUS: fireNocStatus,

    out_errcode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    out_AppliNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    out_Applid: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedure({ sql, binds });

  if (!result || !result.success) {
    console.error("MANDAP STALL ORACLE EXECUTION ERROR:", result?.error);

    throw new Error(
      result?.error || "Mandap Stall procedure execution failed."
    );
  }

  console.log("MANDAP STALL PROCEDURE OUTPUT:", result.outBinds);

  return result.outBinds;
}

module.exports = {
  insertMandapStallPermission,
};
