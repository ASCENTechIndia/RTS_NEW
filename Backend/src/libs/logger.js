
import fs from "node:fs";
import path from "node:path";
import pino from "pino";

const logsDir = path.join(process.cwd(), "logs");

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const isDev = process.env.NODE_ENV !== "production";

// Pretty console in development
const prettyTransport = isDev
  ? pino.transport({
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
        singleLine: true,
      },
    })
  : undefined;

// Log streams
const streams = [
  {
    level: process.env.LOG_LEVEL || "info",
    stream: prettyTransport || process.stdout,
  },
  {
    level: "info",
    stream: fs.createWriteStream(
      path.join(logsDir, "app.log"),
      { flags: "a" }
    ),
  },
  {
    level: "error",
    stream: fs.createWriteStream(
      path.join(logsDir, "error.log"),
      { flags: "a" }
    ),
  },
];

const logger = pino(
  {
    level: process.env.LOG_LEVEL || "info",

    base: {
      service: process.env.SERVICE_NAME || "rts-backend",
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    // Hide sensitive information
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.body.password",
        "req.body.pass",
        "req.body.token",
        "req.body.refreshToken",
        "req.body.otp",
      ],
      censor: "***",
    },

    formatters: {
      level(label) {
        return {
          level: label.toUpperCase(),
        };
      },
    },
  },
  pino.multistream(streams)
);

export default logger;
