// Passwords are stored only as a slow, salted scrypt hash.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const COST = { N: 2 ** 15, r: 8, p: 3 };
const MAX_MEMORY = 64 * 1024 * 1024; // Node's default limit is just too small for this cost
const KEY_BYTES = 32;

// normalize: the same letter typed on another keyboard can be stored differently
const derive = (password, salt, { N, r, p }) =>
    scryptAsync(password.normalize("NFKC"), salt, KEY_BYTES, { N, r, p, maxmem: MAX_MEMORY });

// The cost is saved with the hash, so it can be raised later without breaking old passwords
export async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await derive(password, salt, COST);
    return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password, stored) {
    const [, N, r, p, salt, key] = stored.split("$");
    const expected = Buffer.from(key, "base64");
    const actual = await derive(password, Buffer.from(salt, "base64"), { N: Number(N), r: Number(r), p: Number(p) });
    return timingSafeEqual(actual, expected);
}
