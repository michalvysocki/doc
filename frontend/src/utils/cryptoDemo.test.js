// Run in frontend/ with: node --test src/utils/*.test.js   (built into Node, nothing to install)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  NOTE_KEY,
  checkNote,
  decodeBase64,
  decrypt,
  encodeBase64,
  encrypt,
  newAesKey,
  saveNote,
  sha256,
  tamper,
} from "./cryptoDemo.js";

// A stand-in for localStorage.
function fakeStorage() {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
  };
}

test("SHA-256: known value, and one changed letter changes the hash", async () => {
  assert.equal(
    await sha256("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  assert.notEqual(await sha256("abd"), await sha256("abc"));
});

test("Base64 turns back without any key, also with Polish letters", () => {
  const encoded = encodeBase64("zażółć gęślą jaźń");
  assert.notEqual(encoded, "zażółć gęślą jaźń");
  assert.equal(decodeBase64(encoded), "zażółć gęślą jaźń");
});

test("AES-GCM: decrypts to the same text, new IV every time", async () => {
  const key = await newAesKey();
  const first = await encrypt(key, "Example note");
  const second = await encrypt(key, "Example note");

  assert.equal(await decrypt(key, first), "Example note");
  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test("AES-GCM: a changed ciphertext or another key is refused", async () => {
  const key = await newAesKey();
  const sealed = await encrypt(key, "Example note");

  await assert.rejects(
    decrypt(key, { ...sealed, ciphertext: tamper(sealed.ciphertext) }),
  );
  await assert.rejects(decrypt(await newAesKey(), sealed));
});

test("stored note: ok, changed, damaged JSON, missing", async () => {
  const storage = fakeStorage();
  assert.equal((await checkNote(storage)).status, "missing");

  await saveNote(storage, "Example note");
  assert.equal((await checkNote(storage)).status, "ok");

  const saved = JSON.parse(storage.getItem(NOTE_KEY));
  storage.setItem(NOTE_KEY, JSON.stringify({ ...saved, text: "Changed note" }));
  assert.equal((await checkNote(storage)).status, "changed");

  storage.setItem(NOTE_KEY, "{not json");
  assert.equal((await checkNote(storage)).status, "broken");
});
