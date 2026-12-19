
const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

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

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();

  if (!normalized) return null;

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

function toNullableDate(value) {
  if (!value) return null;

  const normalized = normalizeDigits(value).trim();
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) return null;

  return {
    val: parsed,
    type: oracledb.DATE,
  };
}

function toNullableNvarchar(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return {
    val: String(value),
    type: oracledb.DB_TYPE_NVARCHAR,
  };
}

function mapIdType(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return 1;
  }

  const number = Number(value);

  if (number === 1 || number === 2) return number;

  return ID_TYPE_MAP[String(value).trim().toUpperCase()] ?? 1;
}

function mapYesNo(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return YES_NO_MAP[String(value).trim().toUpperCase()] ?? null;
}

async function insertPropertyDemolitionPermission(payload) {
  const mobile = toNullableNumber(payload.mobileNumber);
  const mobileMar = toNullableNumber(payload.mobileNumberMr) ?? mobile;

  const declarationAccepted =
    payload.declarationAccepted === true ||
    String(payload.declarationAccepted || "").trim().toUpperCase() === "Y"
      ? "Y"
      : "N";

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

  const binds = {
    IN_ULBID: toNullableNumber(payload.ulbId ?? payload.ulbid),

    // Procedure parameter is VARCHAR2.
    IN_USERID: payload.userId != null
      ? String(payload.userId)
      : payload.submittedBy != null
        ? String(payload.submittedBy)
        : null,

    // Procedure expects NUMBER: 1 = Aadhaar, 2 = MahaSarathi.
    IN_IDTYPE: mapIdType(payload.identificationType ?? payload.idType),

    IN_AADHAARNO: payload.applicantAadhaar || null,
    IN_AADHAARNO_MAR: toNullableNvarchar(payload.applicantAadhaarMr),

    IN_APPLICANTNAME: payload.applicantName || null,
    IN_APPLICANTNAME_MAR: toNullableNvarchar(payload.applicantNameMr),

    IN_EMAILID: payload.email || null,
    IN_EMAILID_MAR: toNullableNvarchar(payload.emailMr),

    IN_MOBILENO: mobile,
    IN_MOBILENO_MAR: mobileMar,

    IN_ADDRESS: payload.address || null,
    IN_ADDRESS_MAR: toNullableNvarchar(payload.addressMr),

    IN_PROPTAXNO: payload.propertyTaxNumber || null,
    IN_PROPTAXNO_MAR: toNullableNvarchar(payload.propertyTaxNumberMr),

    IN_MAHAVASTU: mapYesNo(payload.referMahaVastu),

    IN_PROJECTNAME: payload.projectName || null,
    IN_PROJECTNAME_MAR: toNullableNvarchar(payload.projectNameMr),

    IN_SITEADDRESS: payload.siteAddress || null,
    IN_SITEADDRESS_MAR: toNullableNvarchar(payload.siteAddressMr),

    IN_GROSSPLOTAREA: toNullableNumber(payload.grossPlotArea),
    IN_NETPLOTAREA: toNullableNumber(payload.netPlotArea),

    IN_SURVEYDETAILS: payload.tikkaNumber || null,
    IN_SURVEYDETAILS_MAR: toNullableNvarchar(payload.tikkaNumberMr),

    IN_BUILTUPAREA: toNullableNumber(payload.builtUpArea),

    IN_PLOTNO: payload.plotNumber || null,
    IN_FINALPLOTNO: payload.finalPlotNumber || null,
    IN_SECTORNO: payload.sectorNumber || null,

    IN_VILLAGENAME: payload.villageName || null,
    IN_VILLAGENAME_MAR: toNullableNvarchar(payload.villageNameMr),

    IN_NODEVILLAGE: payload.nodeVillage || null,
    IN_NODEVILLAGE_MAR: toNullableNvarchar(payload.nodeVillageMr),

    IN_SECTORGAOTHAN: payload.sectorGaothan || null,
    IN_SECTORGAOTHAN_MAR: toNullableNvarchar(payload.sectorGaothanMr),

    IN_PROFDETAILS: payload.professionalNameAddress || null,
    IN_PROFDETAILS_MAR: toNullableNvarchar(payload.professionalNameAddressMr),

    IN_LICENCENO: payload.licenceNumber || null,
    IN_LICENCEISSUEDATE: toNullableDate(payload.licenceIssueDate),

    IN_PLINEAREA: toNullableNumber(payload.pLineArea),

    IN_DEMOLREASON: payload.demolitionReason || null,
    IN_DEMOLREASON_MAR: toNullableNvarchar(payload.demolitionReasonMr),

    IN_DEMOLSTARTDATE: toNullableDate(payload.demolitionStartDate),
    IN_DEMOLENDDATE: toNullableDate(payload.demolitionEndDate),

    IN_DECLARATION_ACPT: declarationAccepted,

    IN_IPADDRESS: payload.ipAddress || "127.0.0.1",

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

  console.log("PROPERTY DEMOLITION PROCEDURE INPUT:", {
    ...binds,
    OUT_ERRCODE: "BIND_OUT",
    OUT_ERRMSG: "BIND_OUT",
    OUT_APPLINO: "BIND_OUT",
    OUT_APPLID: "BIND_OUT",
  });

  const result = await executeProcedureTMC({ sql, binds });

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
