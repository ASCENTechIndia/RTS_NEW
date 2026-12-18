
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { AppError } from "../libs/errors.js";

/**
 * Generic rate limiter
 *
 * Usage:
 * router.use(rateLimitMiddleware())
 * router.post("/login", rateLimitMiddleware({ max: 10 }))
 */
export function rateLimitMiddleware(options = {}) {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: options.max || 1000,
    standardHeaders: true,
    legacyHeaders: false,

    handler: (req, res, next) => {
      next(
        new AppError(
          options.message || "Too many requests, please try again later",
          429
        )
      );
    },
  });
}

/**
 * OTP-specific limiter
 */
export const otpRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => {
    const mobile = req.body?.mobile;

    return mobile
      ? `mobile:${mobile}`
      : ipKeyGenerator(req.ip);
  },

  handler: (req, res, next) => {
    next(
      new AppError(
        "Too many OTP requests. Please wait and try again.",
        429
      )
    );
  },
});

/**
 * Login-specific limiter
 */
export const loginRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res, next) => {
    next(
      new AppError(
        "Too many login attempts. Please try again later.",
        429
      )
    );
  },
});
