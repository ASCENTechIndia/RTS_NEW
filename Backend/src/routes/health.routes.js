
import express from "express";
import { getConnectionTMC } from "../config/db.js";

const router = express.Router();

router.get("/health", async (req, res) => {
  let conn;

  try {
    conn = await getConnectionTMC();

    const result = await conn.execute(
      "SELECT SYSDATE FROM DUAL"
    );

    return res.json({
      ok: true,
      api: "running",
      db: "connected",
      dbTime: result.rows[0][0],
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      api: "running",
      db: "failed",
      error: error.message,
    });
  } finally {
    if (conn) {
      try {
        await conn.close();
      } catch (closeError) {
        console.error("Health DB connection close error:", closeError);
      }
    }
  }
});

export default router;
