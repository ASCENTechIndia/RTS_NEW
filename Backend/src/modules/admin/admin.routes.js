
import express from "express";
import * as controller from "./admin.controller.js";
import  auth from "../../middlewares/auth.middleware.js";

const router = express.Router();

/**
 * ADMIN-ONLY dynamic query runner
 */
router.post("/query", auth(["ADMIN"]), controller.runQuery);

router.post(
  "/procedure",
  auth(["ADMIN"]),
  controller.executeProcedure
);

export default router;
