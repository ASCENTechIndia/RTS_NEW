const crypto = require("crypto");
const oracledb = require("oracledb");
const { getConnectionTMC } = require("../config/db");
const { AppError } = require("./errors");
const {
  logIntegrateStep,
  logIntegrateWarn,
  logIntegrateError,
} = require("./integrateLogger");

const TRIPLE_DES_BLOCK_SIZE = 8;
const CRC32_POLYNOMIAL = 0xedb88320;
const CRC32_SEED = 0xffffffff;
let crc32TableCache = null;

function getCrc32Table() {
  if (crc32TableCache) {
    return crc32TableCache;
  }

  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let entry = i >>> 0;
    for (let j = 0; j < 8; j++) {
      if ((entry & 1) === 1) {
        entry = ((entry >>> 1) ^ CRC32_POLYNOMIAL) >>> 0;
      } else {
        entry = entry >>> 1;
      }
    }
    table[i] = entry;
  }

  crc32TableCache = table;
  return table;
}

/**
 * Computes IEEE 802.3 CRC-32 as an unsigned 32-bit decimal string,
 * matching CRC32.Compute(Encoding.UTF8.GetBytes(...)).ToString() in CRC32.cs.
 *
 * @param {string|Buffer} input
 * @returns {string}
 */
function computeCrc32(input) {
  const buffer = Buffer.isBuffer(input)
    ? input
    : Buffer.from(String(input ?? ""), "utf8");
  const table = getCrc32Table();

  let crc = CRC32_SEED;
  for (let i = 0; i < buffer.length; i++) {
    crc = ((crc >>> 8) ^ table[(buffer[i] ^ crc) & 0xff]) >>> 0;
  }

  return ((~crc) >>> 0).toString(10);
}

/**
 * Fetches MahaOnline TripleDES encryption credentials from `aorts_mahaoncred_mas`
 * for the given MahaULBID (matching CRC32.initializeCredentials in C#).
 *
 * @param {string|number} mahaUlbId
 * @returns {Promise<{
 *   found: boolean,
 *   mahaUlbId: string,
 *   ulbId: string,
 *   encryptKey: string,
 *   encryptIv: string,
 *   checkSumKey: string,
 *   clientCode: string
 * }>}
 */
async function initializeCredentials(mahaUlbId) {
  const cleanMahaUlbId =
    mahaUlbId !== undefined && mahaUlbId !== null ? String(mahaUlbId).trim() : "";

  if (!cleanMahaUlbId) {
    throw new AppError("MahaULBID is required to fetch encryption credentials.", 400);
  }

  let connection;
  try {
    logIntegrateStep("CREDENTIAL_LOOKUP_START", "Querying aorts_mahaoncred_mas for credentials", {
      mahaUlbId: cleanMahaUlbId,
    });

    connection = await getConnectionTMC();

    const result = await connection.execute(
      `SELECT
         Var_mahaoncred_ULBID,
         Var_mahaoncred_EncryptKey,
         Var_mahaoncred_EncryptIV,
         Var_mahaoncred_CheckSumKey,
         Var_mahaoncred_ClientCode
       FROM aorts_mahaoncred_mas
       WHERE Var_mahaoncred_MAHAULBID = :mahaUlbId`,
      { mahaUlbId: cleanMahaUlbId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (!result.rows || result.rows.length === 0) {
      logIntegrateWarn("CREDENTIAL_LOOKUP_NOT_FOUND", "No credentials found in aorts_mahaoncred_mas", {
        mahaUlbId: cleanMahaUlbId,
      });

      return {
        found: false,
        mahaUlbId: cleanMahaUlbId,
        ulbId: "",
        encryptKey: "",
        encryptIv: "",
        checkSumKey: "",
        clientCode: "",
      };
    }

    const row = result.rows[0];
    const toStr = (val) => (val !== undefined && val !== null ? String(val) : "");

    const credentials = {
      found: true,
      mahaUlbId: cleanMahaUlbId,
      ulbId: toStr(row.VAR_MAHAONCRED_ULBID ?? row.Var_mahaoncred_ULBID),
      encryptKey: toStr(row.VAR_MAHAONCRED_ENCRYPTKEY ?? row.Var_mahaoncred_EncryptKey),
      encryptIv: toStr(row.VAR_MAHAONCRED_ENCRYPTIV ?? row.Var_mahaoncred_EncryptIV),
      checkSumKey: toStr(row.VAR_MAHAONCRED_CHECKSUMKEY ?? row.Var_mahaoncred_CheckSumKey),
      clientCode: toStr(row.VAR_MAHAONCRED_CLIENTCODE ?? row.Var_mahaoncred_ClientCode),
    };

    logIntegrateStep("CREDENTIAL_LOOKUP_SUCCESS", "Fetched MahaOnline credentials from DB", {
      mahaUlbId: cleanMahaUlbId,
      ulbId: credentials.ulbId,
      clientCode: credentials.clientCode,
      hasEncryptKey: Boolean(credentials.encryptKey),
      hasEncryptIv: Boolean(credentials.encryptIv),
      hasCheckSumKey: Boolean(credentials.checkSumKey),
    });

    return credentials;
  } catch (error) {
    logIntegrateError(
      "CREDENTIAL_LOOKUP_ERROR",
      "Failed to fetch credentials from aorts_mahaoncred_mas",
      error,
      { mahaUlbId: cleanMahaUlbId }
    );
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error("Error closing Oracle connection:", closeErr);
      }
    }
  }
}

/**
 * Normalizes a UTF-8 TripleDES key (16 or 24 bytes) for OpenSSL des-ede3-cbc.
 * A 16-byte 2-key TripleDES key [K1, K2] is expanded to [K1, K2, K1].
 */
function resolveTripleDesKey(strKey) {
  if (typeof strKey !== "string" || !strKey) {
    throw new Error("TripleDES key must be a non-empty string.");
  }

  const keyBytes = Buffer.from(strKey, "utf8");
  if (keyBytes.length === 24) {
    return keyBytes;
  }
  if (keyBytes.length === 16) {
    return Buffer.concat([keyBytes, keyBytes.subarray(0, 8)]);
  }

  throw new Error(
    `Invalid TripleDES key length: expected 16 or 24 UTF-8 bytes, got ${keyBytes.length}.`
  );
}

/**
 * Converts a UTF-8 IV string into an 8-byte TripleDES IV buffer.
 */
function resolveTripleDesIv(strIv) {
  if (typeof strIv !== "string" || !strIv) {
    throw new Error("TripleDES IV must be a non-empty string.");
  }

  const ivBytes = Buffer.from(strIv, "utf8");
  if (ivBytes.length !== TRIPLE_DES_BLOCK_SIZE) {
    throw new Error(
      `Invalid TripleDES IV length: expected ${TRIPLE_DES_BLOCK_SIZE} UTF-8 bytes, got ${ivBytes.length}.`
    );
  }

  return ivBytes;
}

/**
 * Applies .NET PaddingMode.Zeros (pads with 0x00 only when not a multiple of 8 bytes).
 */
function padZeros(buffer, blockSize = TRIPLE_DES_BLOCK_SIZE) {
  const remainder = buffer.length % blockSize;
  if (remainder === 0) {
    return buffer;
  }
  return Buffer.concat([buffer, Buffer.alloc(blockSize - remainder, 0)]);
}

/**
 * Encrypts a UTF-8 string using TripleDES-CBC with Zero padding and returns uppercase hex.
 * Matches C# TripleDES.Create() with CipherMode.CBC and PaddingMode.Zeros.
 *
 * @param {string} data
 * @param {string} strKey
 * @param {string} strIv
 * @returns {string}
 */
function simpleTripleDes(data, strKey, strIv) {
  if (typeof data !== "string") {
    throw new Error("Data to encrypt must be a string.");
  }

  const key = resolveTripleDesKey(strKey);
  const iv = resolveTripleDesIv(strIv);
  const dataBytes = Buffer.from(data, "utf8");

  if (dataBytes.length === 0) {
    return "";
  }

  const padded = padZeros(dataBytes);
  const cipher = crypto.createCipheriv("des-ede3-cbc", key, iv);
  cipher.setAutoPadding(false);

  const encrypted = Buffer.concat([cipher.update(padded), cipher.final()]);
  return encrypted.toString("hex").toUpperCase();
}

/**
 * Decrypts a hex-encoded TripleDES-CBC Zero-padded string and trims trailing null bytes.
 * Matches C# SimpleTripleDesDecrypt.
 *
 * @param {string} data
 * @param {string} strKey
 * @param {string} strIv
 * @returns {string}
 */
function simpleTripleDesDecrypt(data, strKey, strIv) {
  if (typeof data !== "string" || !data.trim()) {
    throw new Error("Encrypted hex data must be a non-empty string.");
  }

  const cleanHex = data.trim();
  if (cleanHex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleanHex)) {
    throw new Error("Encrypted data must be a valid hex string.");
  }

  const encryptedBytes = Buffer.from(cleanHex, "hex");
  if (encryptedBytes.length % TRIPLE_DES_BLOCK_SIZE !== 0) {
    throw new Error("Encrypted data length must be a multiple of 8 bytes.");
  }

  const key = resolveTripleDesKey(strKey);
  const iv = resolveTripleDesIv(strIv);

  const decipher = crypto.createDecipheriv("des-ede3-cbc", key, iv);
  decipher.setAutoPadding(false);

  const decrypted = Buffer.concat([
    decipher.update(encryptedBytes),
    decipher.final(),
  ]);

  return decrypted.toString("utf8").replace(/\0+$/, "");
}

/**
 * Fetches credentials for `mahaUlbId` from `aorts_mahaoncred_mas` and encrypts `data`.
 *
 * @param {string} data
 * @param {string|number} mahaUlbId
 * @returns {Promise<{ encryptedData: string, credentials: object }>}
 */
async function encryptWithMahaUlbId(data, mahaUlbId) {
  logIntegrateStep("TRIPLEDES_ENCRYPT_START", "Starting TripleDES encryption", {
    mahaUlbId: mahaUlbId ?? null,
    inputLength: typeof data === "string" ? data.length : 0,
  });

  try {
    const credentials = await initializeCredentials(mahaUlbId);
    if (!credentials.found) {
      throw new AppError(
        `Encryption credentials not found for MahaULBID: ${credentials.mahaUlbId}`,
        404
      );
    }

    const encryptedData = simpleTripleDes(
      data,
      credentials.encryptKey,
      credentials.encryptIv
    );

    logIntegrateStep("TRIPLEDES_ENCRYPT_SUCCESS", "TripleDES encryption completed", {
      mahaUlbId: credentials.mahaUlbId,
      outputLength: encryptedData.length,
    });

    return { encryptedData, credentials };
  } catch (error) {
    logIntegrateError("TRIPLEDES_ENCRYPT_ERROR", "TripleDES encryption failed", error, {
      mahaUlbId: mahaUlbId ?? null,
    });
    throw error;
  }
}

/**
 * Fetches credentials for `mahaUlbId` from `aorts_mahaoncred_mas` and decrypts `encryptedHex`.
 *
 * @param {string} encryptedHex
 * @param {string|number} mahaUlbId
 * @returns {Promise<{ decryptedData: string, credentials: object }>}
 */
async function decryptWithMahaUlbId(encryptedHex, mahaUlbId) {
  logIntegrateStep("TRIPLEDES_DECRYPT_START", "Starting TripleDES decryption", {
    mahaUlbId: mahaUlbId ?? null,
    inputLength: typeof encryptedHex === "string" ? encryptedHex.trim().length : 0,
  });

  try {
    const credentials = await initializeCredentials(mahaUlbId);
    if (!credentials.found) {
      throw new AppError(
        `Encryption credentials not found for MahaULBID: ${credentials.mahaUlbId}`,
        404
      );
    }

    const decryptedData = simpleTripleDesDecrypt(
      encryptedHex,
      credentials.encryptKey,
      credentials.encryptIv
    );

    logIntegrateStep("TRIPLEDES_DECRYPT_SUCCESS", "TripleDES decryption completed", {
      mahaUlbId: credentials.mahaUlbId,
      outputLength: decryptedData.length,
    });

    return { decryptedData, credentials };
  } catch (error) {
    logIntegrateError("TRIPLEDES_DECRYPT_ERROR", "TripleDES decryption failed", error, {
      mahaUlbId: mahaUlbId ?? null,
    });
    throw error;
  }
}

module.exports = {
  initializeCredentials,
  computeCrc32,
  simpleTripleDes,
  simpleTripleDesDecrypt,
  SimpleTripleDes: simpleTripleDes,
  SimpleTripleDesDecrypt: simpleTripleDesDecrypt,
  encryptWithMahaUlbId,
  decryptWithMahaUlbId,
};
