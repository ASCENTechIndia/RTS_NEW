
import dotenv from "dotenv";

dotenv.config();

function must(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }

  return value;
}

export const PORT = process.env.PORT || 5001;

// Oracle Configuration
export const DB_USER = must("DB_USER");
export const DB_PASSWORD = must("DB_PASSWORD");
export const DB_CONNECT_STRING_TMC = must("DB_CONNECT_STRING_TMC");
// export const DB_CONNECT_STRING_ANCL = must("DB_CONNECT_STRING_ANCL");

export const JWT_SECRET = must("JWT_SECRET");
export const JWT_REFRESH_SECRET = must("JWT_REFRESH_SECRET");

export const NODE_ENV = process.env.NODE_ENV || "development";
