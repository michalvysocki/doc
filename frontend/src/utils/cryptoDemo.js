// Demonstrations for the security project: hashing, encoding and encryption
// with the browser's Web Crypto API. No secret here is real.
const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const MAX_DEMO_TEXT = 2000;

export function toHex(buffer) {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function toBase64(buffer) {
  let binary = "";
  for (const byte of new Uint8Array(buffer))
    binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function fromBase64(text) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

// Base64 is an encoding: anyone can turn it back, there is no key.
export const encodeBase64 = (text) => toBase64(encoder.encode(text));
export const decodeBase64 = (text) => decoder.decode(fromBase64(text));

// SHA-256: a fingerprint of the text. Any change gives a different one, and
// the text cannot be read back from it.
export async function sha256(text) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

// AES-GCM with a 256-bit key made in the browser. extractable: false, so not
// even this page's code can read the key out; it lives only until a reload.
export function newAesKey() {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}

// A new random 12-byte IV for every encryption: the same text never gives the
// same ciphertext.
export async function encrypt(key, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(text),
  );
  return { iv: toBase64(iv), ciphertext: toBase64(data) };
}

// Throws when the ciphertext, the IV or the key do not match: GCM's tag also
// checks integrity.
export async function decrypt(key, { iv, ciphertext }) {
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext),
  );
  return decoder.decode(data);
}

// Flips one bit of the first byte, as an attacker changing the stored data would.
export function tamper(base64) {
  const bytes = fromBase64(base64);
  bytes[0] ^= 1;
  return toBase64(bytes);
}

export const NOTE_KEY = "doc-security-demo-note";

// Saves a note with its SHA-256, to see later whether it was changed.
export async function saveNote(storage, text) {
  storage.setItem(
    NOTE_KEY,
    JSON.stringify({ text, sha256: await sha256(text) }),
  );
}

// Reads the note back without trusting it: missing, damaged JSON, changed
// text, or ok.
export async function checkNote(storage) {
  const raw = storage.getItem(NOTE_KEY);
  if (raw === null) return { status: "missing" };
  let note;
  try {
    note = JSON.parse(raw);
  } catch {
    return { status: "broken" };
  }
  if (typeof note?.text !== "string" || typeof note?.sha256 !== "string") {
    return { status: "broken" };
  }
  const actual = await sha256(note.text);
  return {
    status: actual === note.sha256 ? "ok" : "changed",
    text: note.text,
    expected: note.sha256,
    actual,
  };
}
