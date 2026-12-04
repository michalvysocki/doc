// Run in frontend/ with: node --test src/utils/*.test.js   (built into Node, nothing to install)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LIMITS,
  isEmail,
  isOpenRouterKey,
  isUuid,
  newPasswordProblem,
  textProblem,
} from "./validation.js";

test("new password: accepted", () => {
  for (const password of ["correct horse battery", "Zielony-Kubek-77"]) {
    assert.equal(newPasswordProblem("ala@x.pl", password, password), null);
  }
});

test("new password: refused with a reason", () => {
  const cases = [
    ["elevenchars", "Password must have at least 12 characters."],
    ["x".repeat(257), "Password must have at most 256 characters."],
    ["ala-ma-kota-123", "Password must not contain your email."],
    ["abababababab", "Password is too easy to guess."],
  ];
  for (const [password, reason] of cases) {
    assert.equal(newPasswordProblem("ala@x.pl", password, password), reason);
  }
});

test("new password: both entries must match", () => {
  assert.equal(
    newPasswordProblem("ala@x.pl", "correct horse battery", "correct horse"),
    "Passwords do not match.",
  );
});

const FAKE_KEY_A = "sk-or-v1-" + "0123456789abcdef".repeat(4);
const FAKE_KEY_B = "sk-or-v1-" + "f".repeat(64);

test("RegExp email: 2 accepted, 4 refused", () => {
  for (const email of ["jan.kowalski@prz.edu.pl", "ala+doc@example.com"]) {
    assert.equal(isEmail(email), true, email);
  }
  for (const email of [
    "jan@@prz.pl",
    "jan kowalski@prz.pl",
    "jan@prz",
    "jan@-prz.pl",
    "a".repeat(250) + "@x.pl", // over 255 characters: refused before matching
  ]) {
    assert.equal(isEmail(email), false, email);
  }
});

test("RegExp OpenRouter key: 2 accepted, 4 refused", () => {
  for (const key of [FAKE_KEY_A, FAKE_KEY_B]) {
    assert.equal(isOpenRouterKey(key), true);
  }
  for (const key of [
    "sk-or-v1-abc",
    "sk-ant-" + "0".repeat(64),
    "sk-or-v1-" + "A".repeat(64),
    "sk-or-v1-" + "0".repeat(32) + " " + "0".repeat(31),
    FAKE_KEY_A + "0".repeat(20), // over 80 characters
  ]) {
    assert.equal(isOpenRouterKey(key), false, key);
  }
});

test("RegExp UUID: 2 accepted, 4 refused", () => {
  const id = "3f2b8c1e-5a7d-4e9f-9b1c-2d3e4f5a6b7c";
  for (const value of [id, id.toUpperCase()]) {
    assert.equal(isUuid(value), true, value);
  }
  for (const value of [
    "abc",
    "../settings/openrouter-key",
    id.slice(0, 35),
    id + "/../../auth/me",
  ]) {
    assert.equal(isUuid(value), false, value);
  }
});

test("text rule: empty, spaces, limit edge, correct", () => {
  assert.equal(textProblem("", LIMITS.chat), "Write something first.");
  assert.equal(textProblem("   \n ", LIMITS.chat), "Write something first.");
  assert.equal(textProblem("x".repeat(8000), LIMITS.chat), null);
  assert.equal(
    textProblem("x".repeat(8001), LIMITS.chat),
    "At most 8000 characters (now 8001).",
  );
  assert.equal(textProblem("What is a closure?", LIMITS.chat), null);
});
