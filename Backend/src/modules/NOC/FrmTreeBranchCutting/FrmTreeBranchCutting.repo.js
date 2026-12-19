const oracledb = require("oracledb");
const { executeProcedure } = require("../../../db/procedureExecutor");

function toNullableNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function buildTreeNamesStrings(payload) {
  const eng = [];
  const mar = [];
  if (Array.isArray(payload.treeNames)) {
    payload.treeNames.forEach((n, idx) => {
      const en = String(n || "").trim();
      const mr = Array.isArray(payload.treeNamesMr)
        ? String(payload.treeNamesMr[idx] || "").trim()
        : "";
      if (en) {
        eng.push(en);
        mar.push(mr || en);
      }
    });
  } else if (typeof payload.treeNames === "string" && payload.treeNames.trim()) {
    const engParts = payload.treeNames.split("$").map((n) => n.trim()).filter(Boolean);
    const marParts = typeof payload.treeNamesMr === "string" && payload.treeNamesMr.trim()
      ? payload.treeNamesMr.split("$").map((n) => n.trim())
      : [];
    engParts.forEach((en, idx) => {
      eng.push(en);
      mar.push(marParts[idx] || en);
    });
  } else {
    const count = Number(payload.treesToCut);
    if (Number.isInteger(count) && count > 0) {
      for (let i = 1; i <= count; i++) {
        const en = String(payload[`treeName_${i}`] || "").trim();
        const mr = String(payload[`treeNameMr_${i}`] || "").trim();
        if (en) {
          eng.push(en);
          mar.push(mr || en);
        }
      }
    }
  }
  return {
    treeNamesStr: eng.join("$"),
    treeNamesMrStr: mar.join("$"),
  };
}

function resolveIdType(payload) {
  const raw = String(payload.idType ?? payload.identificationType ?? "").trim().toUpperCase();
  if (raw === "1" || raw === "AADHAAR") return 1;
  if (raw === "2" || raw === "MAHASARATHI") return 2;
  return /^\d{12}$/.test(String(payload.applicantAadhaar || "").trim()) ? 1 : 2;
}

/**
 * Call Oracle procedure AORTS_TREECUTTING_INS to insert
 * a Tree Felling / Branch Cutting Permission application.
 */
async function insertTreeBranchCutting(payload) {
  const { treeNamesStr, treeNamesMrStr } = buildTreeNamesStrings(payload);

  const sql = `
    BEGIN
      AORTS_TREECUTTING_INS(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_UserId,
        :in_IDTYPE,
        :in_IDNUMBER,
        :in_APPLICANTNAME,
        :in_APPLICANTNAME_MR,
        :in_MOBILENO,
        :in_EMAIL,
        :in_LOCATION,
        :in_LOCATION_MR,
        :in_TREETYPE,
        :in_TREETYPE_MR,
        :in_TOTALTREES,
        :in_TREESTOCUT,
        :in_TREENAMES,
        :in_TREENAMES_mar,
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
    in_serviceid: toNullableNumber(payload.serviceId ?? payload.serviceid ?? 933),
    in_UserId: payload.userId || payload.submittedBy
      ? String(payload.userId || payload.submittedBy)
      : null,

    in_IDTYPE: resolveIdType(payload),
    in_IDNUMBER: payload.applicantAadhaar || null,
    in_APPLICANTNAME: payload.applicantName || payload.ownerName || null,
    in_APPLICANTNAME_MR:
      payload.applicantNameMr || payload.ownerNameMr || payload.applicantName || null,
    in_MOBILENO: payload.mobile || null,
    in_EMAIL: payload.email || null,

    in_LOCATION: payload.treeLocation || null,
    in_LOCATION_MR: payload.treeLocationMr || payload.treeLocation || null,
    in_TREETYPE: payload.treeType || null,
    in_TREETYPE_MR: payload.treeTypeMr || payload.treeType || null,
    in_TOTALTREES: toNullableNumber(payload.totalTrees),
    in_TREESTOCUT: toNullableNumber(payload.treesToCut),
    in_TREENAMES: treeNamesStr || null,
    in_TREENAMES_mar: treeNamesMrStr || treeNamesStr || null,
    in_REASON: payload.reasonForCutting || null,
    in_REASON_MR: payload.reasonForCuttingMr || payload.reasonForCutting || null,

    out_errcode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
    out_AppliNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
    out_Applid: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = await executeProcedure({ sql, binds });

  if (!result.success) {
    throw new Error(result.error || "Database procedure execution failed");
  }

  return result.outBinds;
}

module.exports = {
  insertTreeBranchCutting,
};
