const oracledb = require("oracledb");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function buildTreeNamesString(payload) {
  if (Array.isArray(payload.treeNames)) {
    return payload.treeNames
      .map((n) => String(n || "").trim())
      .filter(Boolean)
      .join("$");
  }
  if (typeof payload.treeNames === "string" && payload.treeNames.trim()) {
    return payload.treeNames.trim();
  }
  const count = Number(payload.treesToCut);
  if (!Number.isInteger(count) || count <= 0) return "";
  const names = [];
  for (let i = 1; i <= count; i++) {
    names.push(String(payload[`treeName_${i}`] || "").trim());
  }
  return names.join("$");
}

/**
 * Call Oracle procedure AORTS_TREECUTTING_INS to insert
 * a Tree Felling / Branch Cutting Permission application.
 */
async function insertTreeBranchCutting(payload) {
  const treeNamesStr = buildTreeNamesString(payload);

  const sql = `
    BEGIN
      AORTS_TREECUTTING_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_IDNUMBER,
        :in_MOBILENO,
        :in_EMAIL,
        :in_LOCATION,
        :in_LOCATION_MR,
        :in_TREETYPE,
        :in_TREETYPE_MR,
        :in_TOTALTREES,
        :in_TREESTOCUT,
        :in_TREENAMES,
        :in_REASON,
        :in_REASON_MR,
        :out_errcode,
        :out_ErrMsg,
        :out_AppliNo,
        :out_Applid
      );
    END;
  `;

  const binds = {
    in_ulbid: toNullableNumber(payload.ulbId ?? payload.ulbid ?? 3),
    in_corpid: toNullableNumber(payload.corpId ?? payload.corpid ?? 0),
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 5016),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_IDNUMBER: payload.applicantAadhaar || null,
    in_MOBILENO: payload.mobile || null,
    in_EMAIL: payload.email || null,

    in_LOCATION: payload.treeLocation || null,
    in_LOCATION_MR: payload.treeLocationMr || null,
    in_TREETYPE: payload.treeType || null,
    in_TREETYPE_MR: payload.treeTypeMr || null,
    in_TOTALTREES: toNullableNumber(payload.totalTrees),
    in_TREESTOCUT: toNullableNumber(payload.treesToCut),
    in_TREENAMES: treeNamesStr || null,
    in_REASON: payload.reasonForCutting || null,
    in_REASON_MR: payload.reasonForCuttingMr || null,

    out_errcode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    out_AppliNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    out_Applid: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(result.error || "Database procedure execution failed");
  }

  return result.outBinds;
}

module.exports = {
  insertTreeBranchCutting,
};
