
const oracledb = require("oracledb");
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

const YES_NO_MAP = {
  YES: "Y",
  Y: "Y",
  NO: "N",
  N: "N",
};

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value).replace(
    /[०-९]/g,
    (digit) => DEVANAGARI_TO_ASCII[digit]
  );
}

function toNullableString(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  return String(value).trim();
}

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);

  if (!Number.isFinite(number)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return number;
}

function toNullableDate(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const normalized = normalizeDigits(value).trim();
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid ${fieldName}. Use YYYY-MM-DD format.`);
  }

  return {
    val: parsed,
    type: oracledb.DATE,
  };
}

function toNullableNvarchar(value) {
  const normalized = toNullableString(value);

  if (normalized === null) return null;

  return {
    val: normalized,
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function mapIdType(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error("Identification type is required. Use 1 or 2.");
  }

  const normalized = String(value).trim().toUpperCase();
  const numericValue = Number(normalized);

  if (numericValue === 1 || numericValue === 2) {
    return numericValue;
  }

  const mappedValue = ID_TYPE_MAP[normalized];

  if (!mappedValue) {
    throw new Error("Invalid identification type. Use Aadhaar (1) or MahaSarathi (2).");
  }

  return mappedValue;
}

function mapYesNo(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const normalized = String(value).trim().toUpperCase();
  const mappedValue = YES_NO_MAP[normalized];

  if (!mappedValue) {
    throw new Error("Invalid MahaVastu value. Use YES/Y or NO/N.");
  }

  return mappedValue;
}

function mapDeclaration(value) {
  if (
    value === true ||
    ["Y", "YES", "TRUE"].includes(
      String(value).trim().toUpperCase()
    )
  ) {
    return "Y";
  }

  return "N";
}

function validateRequired(bindName, value) {
  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    throw new Error(`${bindName} is required.`);
  }
}

async function insertPropertyDemolitionPermission(payload) {
  const mobile = toNullableNumber(payload.mobileNumber);

  const mobileMar =
    toNullableNumber(payload.mobileNumberMr) ?? mobile;

  const binds = {
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid),

    IN_USERID: toNullableString(
      payload.userId ?? payload.submittedBy
    ),

    IN_IDTYPE: mapIdType(
      payload.identificationType ?? payload.idType
    ),

    IN_AADHAARNO: toNullableString(payload.applicantAadhaar),
    IN_AADHAARNO_MAR: toNullableNvarchar(payload.applicantAadhaarMr),

    IN_APPLICANTNAME: toNullableString(payload.applicantName),
    IN_APPLICANTNAME_MAR: toNullableNvarchar(payload.applicantNameMr),

    IN_EMAILID: toNullableString(payload.email),
    IN_EMAILID_MAR: toNullableNvarchar(payload.emailMr),

    IN_MOBILENO: mobile,
    IN_MOBILENO_MAR: mobileMar,

    IN_ADDRESS: toNullableString(payload.address),
    IN_ADDRESS_MAR: toNullableNvarchar(payload.addressMr),

    IN_PROPTAXNO: toNullableString(payload.propertyTaxNumber),
    IN_PROPTAXNO_MAR: toNullableNvarchar(payload.propertyTaxNumberMr),

    IN_MAHAVASTU: mapYesNo(payload.referMahaVastu),

    IN_PROJECTNAME: toNullableString(payload.projectName),
    IN_PROJECTNAME_MAR: toNullableNvarchar(payload.projectNameMr),

    IN_SITEADDRESS: toNullableString(payload.siteAddress),
    IN_SITEADDRESS_MAR: toNullableNvarchar(payload.siteAddressMr),

    IN_GROSSPLOTAREA: toNullableNumber(payload.grossPlotArea),
    IN_NETPLOTAREA: toNullableNumber(payload.netPlotArea),

    IN_SURVEYDETAILS: toNullableString(payload.tikkaNumber),
    IN_SURVEYDETAILS_MAR: toNullableNvarchar(payload.tikkaNumberMr),

    IN_BUILTUPAREA: toNullableNumber(payload.builtUpArea),

    IN_PLOTNO: toNullableString(payload.plotNumber),
    IN_FINALPLOTNO: toNullableString(payload.finalPlotNumber),
    IN_SECTORNO: toNullableString(payload.sectorNumber),

    IN_VILLAGENAME: toNullableString(payload.villageName),
    IN_VILLAGENAME_MAR: toNullableNvarchar(payload.villageNameMr),

    IN_NODEVILLAGE: toNullableString(payload.nodeVillage),
    IN_NODEVILLAGE_MAR: toNullableNvarchar(payload.nodeVillageMr),

    IN_SECTORGAOTHAN: toNullableString(payload.sectorGaothan),
    IN_SECTORGAOTHAN_MAR: toNullableNvarchar(payload.sectorGaothanMr),

    IN_PROFDETAILS: toNullableString(payload.professionalNameAddress),
    IN_PROFDETAILS_MAR: toNullableNvarchar(
      payload.professionalNameAddressMr
    ),

    IN_LICENCENO: toNullableString(payload.licenceNumber),

    IN_LICENCEISSUEDATE: toNullableDate(
      payload.licenceIssueDate,
      "licenceIssueDate"
    ),

    IN_PLINEAREA: toNullableNumber(payload.pLineArea),

    IN_DEMOLREASON: toNullableString(payload.demolitionReason),
    IN_DEMOLREASON_MAR: toNullableNvarchar(
      payload.demolitionReasonMr
    ),

    IN_DEMOLSTARTDATE: toNullableDate(
      payload.demolitionStartDate,
      "demolitionStartDate"
    ),

    IN_DEMOLENDDATE: toNullableDate(
      payload.demolitionEndDate,
      "demolitionEndDate"
    ),

    IN_DECLARATION_ACPT: mapDeclaration(
      payload.declarationAccepted
    ),

    IN_IPADDRESS: toNullableString(
      payload.ipAddress ?? "127.0.0.1"
    ),

    IN_SERVICEID: toNullableNumber(
      payload.serviceId ?? payload.serviceid ?? 5002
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

  // Required parameter validation
  const requiredFields = [
    ["IN_ULBID", binds.IN_ULBID],
    ["IN_USERID", binds.IN_USERID],
    ["IN_IDTYPE", binds.IN_IDTYPE],
    ["IN_AADHAARNO", binds.IN_AADHAARNO],
    ["IN_APPLICANTNAME", binds.IN_APPLICANTNAME],
    ["IN_APPLICANTNAME_MAR", binds.IN_APPLICANTNAME_MAR],
    ["IN_MOBILENO", binds.IN_MOBILENO],
    ["IN_ADDRESS", binds.IN_ADDRESS],
    ["IN_ADDRESS_MAR", binds.IN_ADDRESS_MAR],
    ["IN_PROPTAXNO", binds.IN_PROPTAXNO],
    ["IN_PROFDETAILS", binds.IN_PROFDETAILS],
    ["IN_PROFDETAILS_MAR", binds.IN_PROFDETAILS_MAR],
    ["IN_LICENCENO", binds.IN_LICENCENO],
    ["IN_LICENCEISSUEDATE", binds.IN_LICENCEISSUEDATE],
    ["IN_DEMOLREASON", binds.IN_DEMOLREASON],
    ["IN_DEMOLREASON_MAR", binds.IN_DEMOLREASON_MAR],
    ["IN_DEMOLSTARTDATE", binds.IN_DEMOLSTARTDATE],
    ["IN_DEMOLENDDATE", binds.IN_DEMOLENDDATE],
    ["IN_SERVICEID", binds.IN_SERVICEID],
  ];

  for (const [name, value] of requiredFields) {
    validateRequired(name, value);
  }

  if (binds.IN_DECLARATION_ACPT !== "Y") {
    throw new Error("Please accept the declaration.");
  }

  console.log("PROPERTY DEMOLITION PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const sql = `
    BEGIN
      AORTS_PROPDEMOLITION_APPLI_INS(
        :IN_ULBID,
        :IN_USERID,
        :IN_IDTYPE,
        :IN_AADHAARNO,
        :IN_AADHAARNO_MAR,
        :IN_APPLICANTNAME,
        :IN_APPLICANTNAME_MAR,
        :IN_EMAILID,
        :IN_EMAILID_MAR,
        :IN_MOBILENO,
        :IN_MOBILENO_MAR,
        :IN_ADDRESS,
        :IN_ADDRESS_MAR,
        :IN_PROPTAXNO,
        :IN_PROPTAXNO_MAR,
        :IN_MAHAVASTU,
        :IN_PROJECTNAME,
        :IN_PROJECTNAME_MAR,
        :IN_SITEADDRESS,
        :IN_SITEADDRESS_MAR,
        :IN_GROSSPLOTAREA,
        :IN_NETPLOTAREA,
        :IN_SURVEYDETAILS,
        :IN_SURVEYDETAILS_MAR,
        :IN_BUILTUPAREA,
        :IN_PLOTNO,
        :IN_FINALPLOTNO,
        :IN_SECTORNO,
        :IN_VILLAGENAME,
        :IN_VILLAGENAME_MAR,
        :IN_NODEVILLAGE,
        :IN_NODEVILLAGE_MAR,
        :IN_SECTORGAOTHAN,
        :IN_SECTORGAOTHAN_MAR,
        :IN_PROFDETAILS,
        :IN_PROFDETAILS_MAR,
        :IN_LICENCENO,
        :IN_LICENCEISSUEDATE,
        :IN_PLINEAREA,
        :IN_DEMOLREASON,
        :IN_DEMOLREASON_MAR,
        :IN_DEMOLSTARTDATE,
        :IN_DEMOLENDDATE,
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

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(
      result.error || "Property Demolition procedure execution failed"
    );
  }

  return result.outBinds;
}

module.exports = {
  insertPropertyDemolitionPermission,
};
