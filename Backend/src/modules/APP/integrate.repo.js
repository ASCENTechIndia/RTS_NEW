const oracledb = require("oracledb");
const { getConnectionTMC } = require("../../config/db");

/**
 * Calls `aorts_MahaOndata_Ins` to log the MahaOnline GetParameter request & decrypted XML response.
 */
async function insertMahaOnData({
  ulbId,
  requestString,
  responseString,
  trackId = 0,
  applicationId = "",
  serviceId = 0,
  methodName = "GetParameter",
  encryptedFinalString,
  mahaUlbId,
  districtId = 0,
}) {
  let connection;
  try {
    connection = await getConnectionTMC();

    const result = await connection.execute(
      `BEGIN
         aorts_MahaOndata_Ins(
           :in_ulbid,
           :in_requeststring,
           :in_responsestring,
           :in_trackid,
           :in_applicationid,
           :in_serviceid,
           :in_methodname,
           :in_encryptedFinalString,
           :in_mahaulbid,
           :in_districtid,
           :Out_ErrorCode,
           :Out_ErrorMsg
         );
       END;`,
      {
        in_ulbid: { dir: oracledb.BIND_IN, val: Number(ulbId), type: oracledb.NUMBER },
        in_requeststring: {
          dir: oracledb.BIND_IN,
          val: String(requestString || ""),
          type: oracledb.STRING,
        },
        in_responsestring: {
          dir: oracledb.BIND_IN,
          val: String(responseString || ""),
          type: oracledb.STRING,
        },
        in_trackid: { dir: oracledb.BIND_IN, val: Number(trackId || 0), type: oracledb.NUMBER },
        in_applicationid: {
          dir: oracledb.BIND_IN,
          val: applicationId ? String(applicationId) : "",
          type: oracledb.STRING,
        },
        in_serviceid: { dir: oracledb.BIND_IN, val: Number(serviceId || 0), type: oracledb.NUMBER },
        in_methodname: {
          dir: oracledb.BIND_IN,
          val: String(methodName || "GetParameter"),
          type: oracledb.STRING,
        },
        in_encryptedFinalString: {
          dir: oracledb.BIND_IN,
          val: String(encryptedFinalString || ""),
          type: oracledb.STRING,
        },
        in_mahaulbid: { dir: oracledb.BIND_IN, val: Number(mahaUlbId), type: oracledb.NUMBER },
        in_districtid: {
          dir: oracledb.BIND_IN,
          val:
            districtId !== null && districtId !== undefined && String(districtId).trim() !== ""
              ? Number(districtId)
              : 0,
          type: oracledb.NUMBER,
        },
        Out_ErrorCode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        Out_ErrorMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 4000 },
      },
      { autoCommit: true }
    );

    return {
      errorCode: result.outBinds.Out_ErrorCode,
      errorMsg: result.outBinds.Out_ErrorMsg,
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error("Error closing Oracle connection:", closeErr);
      }
    }
  }
}

/**
 * Calls `aorts_MahaOnUser_Ins` to upsert the MahaOnline user and return session details.
 */
async function insertMahaOnUser({ corpId = 10001, ulbId, xmlString }) {
  let connection;
  try {
    connection = await getConnectionTMC();

    const result = await connection.execute(
      `BEGIN
         aorts_MahaOnUser_Ins(
           :in_corpid,
           :in_ulbID,
           :in_xmlstring,
           :out_userUniqueId,
           :out_userName,
           :out_userFullName,
           :out_lastlogin,
           :out_lastlogout,
           :Out_ErrorCode,
           :Out_ErrorMsg,
           :out_StrInfo,
           :out_usertype
         );
       END;`,
      {
        in_corpid: { dir: oracledb.BIND_IN, val: Number(corpId || 10001), type: oracledb.NUMBER },
        in_ulbID: { dir: oracledb.BIND_IN, val: Number(ulbId), type: oracledb.NUMBER },
        in_xmlstring: {
          dir: oracledb.BIND_IN,
          val: String(xmlString || ""),
          type: oracledb.STRING,
        },
        out_userUniqueId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        out_userName: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
        out_userFullName: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 500 },
        out_lastlogin: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 200 },
        out_lastlogout: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 200 },
        Out_ErrorCode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        Out_ErrorMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 4000 },
        out_StrInfo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1000 },
        out_usertype: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 50 },
      },
      { autoCommit: true }
    );

    const out = result.outBinds;
    return {
      userUniqueId: out.out_userUniqueId,
      userName: out.out_userName,
      userFullName: out.out_userFullName,
      lastLogin: out.out_lastlogin,
      lastLogout: out.out_lastlogout,
      errorCode: out.Out_ErrorCode,
      errorMsg: out.Out_ErrorMsg,
      strInfo: out.out_StrInfo,
      userType: out.out_usertype,
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error("Error closing Oracle connection:", closeErr);
      }
    }
  }
}

/**
 * Resolves internal RTS serviceId & deptId from MahaOnline service ID (`ns`) and MahaULBID.
 */
async function getServiceDetailsByMahaService({ mahaServId, mahaUlbId }) {
  if (!mahaServId || !mahaUlbId) {
    return null;
  }

  let connection;
  try {
    connection = await getConnectionTMC();

    const result = await connection.execute(
      `SELECT
         num_mahaservcon_serviceid AS serviceId,
         num_service_deptid AS deptId,
         var_service_eng_name AS serviceName
       FROM aorts_mahaservcon_mas
       INNER JOIN aorts_service_def
         ON num_service_serviceid = num_mahaservcon_serviceid
       WHERE num_mahaservcon_mahaservid = :mahaServId
         AND num_mahaservcon_mahaulbid = :mahaUlbId`,
      {
        mahaServId: String(mahaServId).trim(),
        mahaUlbId: String(mahaUlbId).trim(),
      },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (!result.rows || result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      serviceId: row.SERVICEID ?? row.serviceId ?? null,
      deptId: row.DEPTID ?? row.deptId ?? null,
      serviceName: row.SERVICENAME ?? row.serviceName ?? "",
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error("Error closing Oracle connection:", closeErr);
      }
    }
  }
}

module.exports = {
  insertMahaOnData,
  insertMahaOnUser,
  getServiceDetailsByMahaService,
};
