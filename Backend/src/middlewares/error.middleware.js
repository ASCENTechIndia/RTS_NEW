
import { AppError } from "../libs/errors.js";
import logger from "../libs/logger.js";

const errorMiddleware = (err, req, res, next) => {
  logger.error(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({
      ok: false,
      error: err.message,
    });
  }

  return res.status(500).json({
    ok: false,
    error: "Internal Server Error",
  });
};

export default errorMiddleware;
