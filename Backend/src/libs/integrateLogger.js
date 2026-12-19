const fs = require("fs");
const path = require("path");

const LOGS_DIR = path.join(process.cwd(), "logs");

const SENSITIVE_KEYS = new Set([
  "encryptKey",
  "encryptIv",
  "checkSumKey",
  "strKey",
  "strIv",
  "password",
  "token",
  "refreshToken",
]);

function ensureLogsDir() {
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
}

function getDateParts(date = new Date()) {
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  return {
    year: String(date.getFullYear()),
    month: pad(date.getMonth() + 1),
    day: pad(date.getDate()),
    hours: pad(date.getHours()),
    minutes: pad(date.getMinutes()),
    seconds: pad(date.getSeconds()),
    ms: pad(date.getMilliseconds(), 3),
  };
}

function formatLocalDateTime(date = new Date()) {
  const { year, month, day, hours, minutes, seconds, ms } = getDateParts(date);
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${ms}`;
}

/**
 * Returns the date-wise integration log file path, e.g.:
 * Backend/logs/2026-12-19_MahaOnline_Integrate.log
 */
function getIntegrateLogFilePath(date = new Date()) {
  const { year, month, day } = getDateParts(date);
  return path.join(LOGS_DIR, `${year}-${month}-${day}_MahaOnline_Integrate.log`);
}

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== "object") return meta;

  if (Array.isArray(meta)) {
    return meta.map(sanitizeMeta);
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.has(key)) {
      sanitized[key] = "***";
    } else if (value && typeof value === "object") {
      sanitized[key] = sanitizeMeta(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Appends a timestamped step entry to the date-wise MahaOnline integration log file.
 *
 * @param {string} step - Step identifier
 * @param {string} message - Human-readable step description
 * @param {object} [meta] - Optional structured metadata (str, checksum, xml, etc.)
 * @param {"INFO"|"WARN"|"ERROR"} [level="INFO"] - Log severity
 */
function writeIntegrateLog(step, message, meta = null, level = "INFO") {
  try {
    ensureLogsDir();

    const now = new Date();
    const logFilePath = getIntegrateLogFilePath(now);
    const localTime = formatLocalDateTime(now);
    const isoTime = now.toISOString();
    const safeMeta = meta ? sanitizeMeta(meta) : null;
    const metaSuffix =
      safeMeta && Object.keys(safeMeta).length > 0
        ? ` | ${JSON.stringify(safeMeta)}`
        : "";

    const line = `[${localTime}] [${isoTime}] [${level}] [${step}] ${message}${metaSuffix}\n`;
    fs.appendFileSync(logFilePath, line, "utf8");
  } catch (err) {
    console.error("Failed to write date-wise integrate log:", err.message);
  }
}

function logIntegrateStep(step, message, meta = null) {
  writeIntegrateLog(step, message, meta, "INFO");
}

function logIntegrateWarn(step, message, meta = null) {
  writeIntegrateLog(step, message, meta, "WARN");
}

function logIntegrateError(step, message, error = null, meta = null) {
  const errorDetails =
    error instanceof Error
      ? { errorName: error.name, errorMessage: error.message, status: error.status }
      : error
      ? { error }
      : {};

  writeIntegrateLog(
    step,
    message,
    { ...(meta || {}), ...errorDetails },
    "ERROR"
  );
}

module.exports = {
  LOGS_DIR,
  getIntegrateLogFilePath,
  logIntegrateStep,
  logIntegrateWarn,
  logIntegrateError,
};
