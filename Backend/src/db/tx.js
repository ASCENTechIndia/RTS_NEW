
import { getConnectionTMC } from "../config/db.js";

export async function withTxTMC(fn) {
  let connection;

  try {
    connection = await getConnectionTMC();

    const result = await fn(connection);

    await connection.commit();

    return result;
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Transaction rollback failed:", rollbackError);
      }
    }

    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Transaction connection close failed:", closeError);
      }
    }
  }
}
