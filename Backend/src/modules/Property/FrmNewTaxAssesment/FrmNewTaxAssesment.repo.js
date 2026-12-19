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

const ID_TYPE_MAP = {
  AADHAAR: "A",
  A: "A",
  MAHASARATHI: "M",
  M: "M",
};

const GENDER_MAP = {
  MALE: "M",
  M: "M",
  FEMALE: "F",
  F: "F",
  OTHER: "O",
  O: "O",
};

const ASSESSMENT_TYPE_MAP = {
  OC_RECEIVED: 1,
  OC_NOT_RECEIVED: 2,
  LAND: 3,
};

const CC_AVAILABLE_MAP = {
  YES: "Y",
  Y: "Y",
  NO: "N",
  N: "N",
};

function normalizeDigits(value) {
  if (value === undefined || value === null) return "";
  return String(value).replace(/[०-९]/g, (d) => DEVANAGARI_TO_ASCII[d] ?? d);
}

function toNullableNumber(value) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function toNullableDate(value) {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  return { val: parsed, type: oracledb.DATE };
}

function mapAssessmentType(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  if (Number.isInteger(num)) return num;
  return ASSESSMENT_TYPE_MAP[String(value).trim().toUpperCase()] ?? null;
}

/**
 * Call Oracle procedure aorts_PROPERTYASSESSMENT_APPLI_INS to insert
 * a New Property Tax Assessment application.
 */
async function insertNewPropertyTaxAssessment(payload) {
  return logPropertyFormInsert("NEW PROPERTY TAX ASSESSMENT", payload);
}

module.exports = {
  insertNewPropertyTaxAssessment,
};
