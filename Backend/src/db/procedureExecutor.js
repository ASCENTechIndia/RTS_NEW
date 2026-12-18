
import oracledb from "oracledb";
import { getConnectionTMC } from "../config/db.js";

export async function executeProcedureTMC({ sql, binds = {} }) {
  let connection;

  try {
    connection = await getConnectionTMC();

    const start = Date.now();

    const result = await connection.execute(sql, binds, {
      autoCommit: true,
    });

    const duration = Date.now() - start;

    return {
      success: true,
      outBinds: result.outBinds || {},
      executionTimeMs: duration,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}
