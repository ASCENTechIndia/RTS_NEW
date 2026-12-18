
import { ZodError } from "zod";

export const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse(req.body);

    // Apply Zod defaults and transformations
    req.body = parsed;

    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const first = error.issues?.[0];

      return res.status(400).json({
        ok: false,
        error: first?.message || "Validation failed",
        field: first?.path?.join(".") || undefined,
      });
    }

    return next(error);
  }
};
