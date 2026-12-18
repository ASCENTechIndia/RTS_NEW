
import jwt from "jsonwebtoken";
import { AppError } from "../libs/errors.js";
import { JWT_SECRET } from "../config/env.js";

export default function auth(allowedRoles = null) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || "";

      if (!authHeader.startsWith("Bearer ")) {
        throw new AppError("Authorization token missing", 401);
      }

      const token = authHeader.substring(7).trim();

      if (!token) {
        throw new AppError("Authorization token missing", 401);
      }

      let decoded;

      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (error) {
        throw new AppError("Invalid or expired token", 401);
      }

      req.user = {
        id: decoded.sub,
        ...decoded,
      };

      // ✅ Role Guard
      if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
        const userRoles = decoded.roles || decoded.role || [];
        const rolesArr = Array.isArray(userRoles)
          ? userRoles
          : [userRoles];

        const hasAccess = rolesArr.some((role) =>
          allowedRoles.includes(role)
        );

        if (!hasAccess) {
          throw new AppError("Forbidden", 403);
        }
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
