const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

const GENDER_MAP = {
  MALE: 1,
  M: 1,
  FEMALE: 2,
  F: 2,
  OTHER: 3,
  O: 3,
};

const NATURE_MAP = {
  "OFC CABLE": 1,
  CABLE: 2,
  "GAS PIPELINE": 3,
  "ELECTRICAL LINE": 4,
  "SEWERAGE LINE": 5,
  "WATER SUPPLY PIPELINE": 6,
  "OTHER SIMILAR WORKS": 7,
};

const METHOD_MAP = {
  HDD: 1,
  "OPEN TRENCHING": 2,
  PITS: 3,
  DUCT: 4,
};

const PAYMODE_MAP = {
  DD: 1,
  RTGS: 2,
};

const REINSTATEMENT_MAP = {
  APPLICANT_AGENCY: 1,
  MUNICIPAL_ULB: 2,
};

function toNullableNumber(value) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toRequiredNumber(value, fieldName) {
  const num = Number(value);

  if (value === undefined || value === null || String(value).trim() === "" || !Number.isFinite(num)) {
    throw new Error(`${fieldName} must be a valid number`);
  }

  return num;
}

function toNullableMobile(value) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const mobile = String(value).trim();

  if (!/^\d{10}$/.test(mobile)) {
    throw new Error("Mobile number must contain exactly 10 digits");
  }

  return Number(mobile);
}

function mapCode(value, map) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const num = Number(value);

  if (Number.isInteger(num)) {
    return num;
  }

  return map[String(value).trim().toUpperCase()] ?? null;
}

async function insertRoadCuttingPermission(payload) {
  // Procedure accepts only one IN_NATURE NUMBER.
  const rawNature = Array.isArray(payload.excavationNature)
    ? payload.excavationNature[0]
    : payload.excavationNature;

  const gender = mapCode(payload.gender, GENDER_MAP);
  const nature = mapCode(rawNature, NATURE_MAP);
  const method = mapCode(payload.excavationMethod, METHOD_MAP);
  const payMode = mapCode(payload.paymentMode, PAYMODE_MAP);
  const reinstatement = mapCode(
    payload.reinstatementAgency,
    REINSTATEMENT_MAP
  );

  const sql = `
    BEGIN
      AORTS_ROADEXCAVATION_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_userid,
        :in_idnumber,
        :in_gender,
        :in_applicantname,
        :in_mobileno,
        :in_companyname,
        :in_companymobile,
        :in_companyemail,
        :in_nature,
        :in_otherwork,
        :in_sitelocation,
        :in_origin,
        :in_destination,
        :in_length,
        :in_width,
        :in_depth,
        :in_method,
        :in_supervisorname,
        :in_supervisormobile,
        :in_paymode,
        :in_reinstatement,
        :out_errcode,
        :out_errmsg,
        :out_applino,
        :out_applid
      );
    END;
  `;

  const binds = {
    in_ulbid: {
      val: toRequiredNumber(payload.ulbId ?? payload.ulbid ?? 3, "ULB ID"),
      type: oracledb.NUMBER,
    },

    in_corpid: {
      val: toRequiredNumber(payload.corpId ?? payload.corpid ?? 0, "Corporation ID"),
      type: oracledb.NUMBER,
    },

    in_serviceid: {
      val: toRequiredNumber(payload.serviceId ?? payload.serviceid ?? 5015, "Service ID"),
      type: oracledb.NUMBER,
    },

    // Procedure signature: IN_USERID VARCHAR2
    in_userid: {
      val: payload.userId || payload.submittedBy
        ? String(payload.userId || payload.submittedBy)
        : null,
      type: oracledb.STRING,
    },

    in_idnumber: {
      val: payload.aadhaarNumber || null,
      type: oracledb.STRING,
    },

    in_gender: {
      val: gender,
      type: oracledb.NUMBER,
    },

    in_applicantname: {
      val: payload.applicantName || null,
      type: oracledb.STRING,
    },

    // Procedure signature: IN_MOBILENO NUMBER
    in_mobileno: {
      val: toNullableMobile(payload.applicantMobile),
      type: oracledb.NUMBER,
    },

    in_companyname: {
      val: payload.companyName || null,
      type: oracledb.STRING,
    },

    // Procedure signature: IN_COMPANYMOBILE NUMBER
    in_companymobile: {
      val: toNullableMobile(payload.companyContact),
      type: oracledb.NUMBER,
    },

    in_companyemail: {
      val: payload.companyEmail || null,
      type: oracledb.STRING,
    },

    in_nature: {
      val: nature,
      type: oracledb.NUMBER,
    },

    in_otherwork: {
      val: payload.otherExcavationNature || null,
      type: oracledb.STRING,
    },

    in_sitelocation: {
      val: payload.excavationSite || null,
      type: oracledb.STRING,
    },

    in_origin: {
      val: payload.originPoint || null,
      type: oracledb.STRING,
    },

    in_destination: {
      val: payload.destinationPoint || null,
      type: oracledb.STRING,
    },

    in_length: {
      val: toNullableNumber(payload.excavationLength),
      type: oracledb.NUMBER,
    },

    in_width: {
      val: toNullableNumber(payload.excavationWidth),
      type: oracledb.NUMBER,
    },

    in_depth: {
      val: toNullableNumber(payload.excavationDepth),
      type: oracledb.NUMBER,
    },

    in_method: {
      val: method,
      type: oracledb.NUMBER,
    },

    in_supervisorname: {
      val: payload.supervisorName || null,
      type: oracledb.STRING,
    },

    // Procedure signature: IN_SUPERVISORMOBILE NUMBER
    in_supervisormobile: {
      val: toNullableMobile(payload.supervisorContact),
      type: oracledb.NUMBER,
    },

    in_paymode: {
      val: payMode,
      type: oracledb.NUMBER,
    },

    in_reinstatement: {
      val: reinstatement,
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

  console.log("ROAD CUTTING PROCEDURE INPUT:", binds);

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Road Cutting procedure execution failed"
    );
  }

  console.log("ROAD CUTTING PROCEDURE OUTPUT:", result.outBinds);

  return result.outBinds;
}

module.exports = {
  insertRoadCuttingPermission,
};