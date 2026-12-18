
import asyncHandler from "../../libs/asyncHandler.js";
import { ok } from "../../libs/response.js";
import * as service from "./admin.service.js";

/**
 * POST /api/admin/query
 * body:
 * {
 *   "sql": "SELECT * FROM users WHERE id = $1",
 *   "params": [1]
 * }
 */
export const runQuery = asyncHandler(async (req, res) => {
  const { sql, params, allowWrite } = req.body;

  const result = await service.runDynamicQuery({
    sql,
    params,
    allowWrite: Boolean(allowWrite),
  });

  return ok(res, result, "Query executed");
});

export const executeProcedure = asyncHandler(async (req, res) => {
  const { name, params, isFunction } = req.body;

  const result = await service.runStoredProcedure({
    name,
    params,
    isFunction,
  });

  return ok(res, result, "Procedure executed");
});
