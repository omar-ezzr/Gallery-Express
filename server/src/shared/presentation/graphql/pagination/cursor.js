const AppError = require("../../../errors/AppError");

function encodeCursor({ createdAt, id }) {
  const payload = {
    createdAt: new Date(createdAt).toISOString(),
    id: id?.toString?.() || id,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
}

function decodeCursor(cursor) {
  try {
    const payload = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
    const createdAt = new Date(payload.createdAt);

    if (!payload.id || Number.isNaN(createdAt.getTime())) {
      throw new Error("Invalid cursor payload");
    }

    return {
      createdAt,
      id: payload.id,
    };
  } catch (error) {
    throw new AppError("Invalid pagination cursor", 400, "BAD_USER_INPUT");
  }
}

module.exports = {
  encodeCursor,
  decodeCursor,
};
