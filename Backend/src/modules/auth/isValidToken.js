
import oracledb from "oracledb";
import getConnection from "../../config/db.js";
// import logger from "../../libs/logger.js";

async function isValidToken(req, res) {
  const tokenno =
    req.cookies?.access_token ||
    req.body?.in_tokenno;

  let connection;

  try {
    connection = await getConnection();

    const binds = {
      in_mode: 2,
      in_userid: "",
      in_UserPassword: "",
      in_tokenno: tokenno,
      in_ipaddress: "",
      in_requestloginurl: "",
      in_requestfromurl: "",
      in_deptFlag: "",

      out_ErrorCode: {
        dir: oracledb.BIND_OUT,
        type: oracledb.NUMBER,
      },
      out_ErrorMsg: {
        dir: oracledb.BIND_OUT,
        type: oracledb.STRING,
        maxSize: 3000,
      },
      out_userid: {
        dir: oracledb.BIND_OUT,
        type: oracledb.STRING,
        maxSize: 3000,
      },
      out_encpassword: {
        dir: oracledb.BIND_OUT,
        type: oracledb.STRING,
        maxSize: 3000,
      },
    };

    const result = await connection.execute(
      `BEGIN
         admins.aoma_singlelogintoken_ins(
           :in_mode,
           :in_userid,
           :in_UserPassword,
           :in_tokenno,
           :in_ipaddress,
           :in_requestloginurl,
           :in_requestfromurl,
           :in_deptFlag,
           :out_ErrorCode,
           :out_ErrorMsg,
           :out_userid,
           :out_encpassword
         );
       END;`,
      binds
    );

    return res.status(200).json({
      success: true,
      outBinds: result.outBinds,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        // Ignore connection close error
      }
    }
  }
}

export default isValidToken;
