
import oracledb from "oracledb";

import {
  DB_USER,
  DB_PASSWORD,
  DB_CONNECT_STRING_TMC,
} from "./env.js";

export async function getConnectionTMC() {
  try {
    const connection = await oracledb.getConnection({
      user: DB_USER,
      password: DB_PASSWORD,
      connectString: DB_CONNECT_STRING_TMC,
    });

    return connection;
  } catch (error) {
    console.error("Oracle DB connection error:", error);
    throw error;
  }
}
