const REDACTED_KEYS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "password",
  "passwordhash",
  "token",
  "refreshtoken",
  "accesstoken",
  "secret",
  "jwtsecret",
  "stripesecretkey",
  "stripewebhooksecret",
  "webhooksecret",
  "paymentwebhooksecret",
]);

function redactValue(value, depth = 0) {
  if (depth > 5 || value === null || value === undefined) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const output = {};
    for (const [key, val] of Object.entries(value)) {
      if (REDACTED_KEYS.has(key.toLowerCase())) {
        output[key] = "[REDACTED]";
      } else {
        output[key] = redactValue(val, depth + 1);
      }
    }
    return output;
  }

  return value;
}

function writeLog(level, message, metadata = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redactValue(metadata),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

const logger = {
  info(message, metadata) {
    writeLog("info", message, metadata);
  },
  warn(message, metadata) {
    writeLog("warn", message, metadata);
  },
  error(message, metadata) {
    writeLog("error", message, metadata);
  },
  redactValue,
};

module.exports = logger;
