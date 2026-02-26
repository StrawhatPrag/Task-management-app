const CryptoJS = require("crypto-js");

const getKey = () => {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || key.length < 16) {
    throw new Error("ENCRYPTION_KEY must be at least 16 characters");
  }
  return key;
};

/**
 * Encrypts a string value using AES-256
 */
const encrypt = (value) => {
  if (value === null || value === undefined || value === "") return value;
  return CryptoJS.AES.encrypt(String(value), getKey()).toString();
};

/**
 * Decrypts an AES-encrypted string
 */
const decrypt = (value) => {
  if (value === null || value === undefined || value === "") return value;
  try {
    const bytes = CryptoJS.AES.decrypt(value, getKey());
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return value; // Return as-is if decryption fails (e.g. already plaintext)
  }
};

/**
 * Encrypts sensitive fields on a task object before storing
 */
const encryptTaskFields = (taskData) => {
  const encrypted = { ...taskData };
  if (encrypted.title !== undefined) encrypted.title = encrypt(encrypted.title);
  if (encrypted.description !== undefined) encrypted.description = encrypt(encrypted.description);
  return encrypted;
};

/**
 * Decrypts sensitive fields on a task object (from DB) before sending to client
 */
const decryptTaskFields = (task) => {
  if (!task) return task;
  const obj = task.toObject ? task.toObject() : { ...task };
  obj.title = decrypt(obj.title);
  obj.description = decrypt(obj.description);
  return obj;
};

module.exports = { encrypt, decrypt, encryptTaskFields, decryptTaskFields };
