
import oracledb from "oracledb";
import { getConnectionTMC } from "../config/db.js";

/**
 * Generic query executor (Oracle)
 *
 * @param {string} sql - SQL with :params
 * @param {Object} binds - Bind variables
 * @param {Object} options - Extra options
 */
export async function executeQueryTMC(
  sql,
  binds = {},
  options = {}
) {
  let connection;

  try {
    connection = await getConnectionTMC();

    const start = Date.now();

    const result = await connection.execute(
      sql,
      binds,
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        autoCommit: options.autoCommit || false,
      }
    );

    const duration = Date.now() - start;

    return {
      success: true,
      rows: result.rows || [],
      rowCount: result.rows ? result.rows.length : 0,
      executionTimeMs: duration,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error("Error closing connection:", error);
      }
    }
  }
}
