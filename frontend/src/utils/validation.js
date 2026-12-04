export const MIN_NEW_PASSWORD = 12;
export const MAX_PASSWORD = 256;
export const MAX_EMAIL = 255;
export const MAX_OPENROUTER_KEY = 80;

// Same limits as the server (backend/src/schemas.py).
export const LIMITS = { chat: 8000, coursePrompt: 4000, answer: 20000 };

// Length is checked before the pattern, so a huge input never reaches the regex.
function matches(pattern, value, maxLength) {
  return (
    typeof value === "string" &&
    value.length <= maxLength &&
    pattern.test(value)
  );
}

// 1. Email of a new account: local part, "@", domain labels, a 2–24 letter ending.
export const EMAIL =
  /^[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
export const isEmail = (value) => matches(EMAIL, value.trim(), MAX_EMAIL);

// 2. OpenRouter key: "sk-or-v1-" and 64 lowercase hex digits (73 characters).
export const OPENROUTER_KEY = /^sk-or-v1-[0-9a-f]{64}$/;
export const isOpenRouterKey = (value) =>
  matches(OPENROUTER_KEY, value.trim(), MAX_OPENROUTER_KEY);

// 3. Id of a course or topic in the address: a UUID (8-4-4-4-12 hex digits).
export const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (value) => matches(UUID, value, 36);

// Rules for a new password. The server checks the same ones (schemas.Registration),
// plus a list of common passwords; this only gives the learner the answer sooner.
export function newPasswordProblem(email, password, repeated) {
  if (password.length < MIN_NEW_PASSWORD)
    return `Password must have at least ${MIN_NEW_PASSWORD} characters.`;
  if (password.length > MAX_PASSWORD)
    return `Password must have at most ${MAX_PASSWORD} characters.`;
  const localPart = email.trim().split("@")[0].toLowerCase();
  if (localPart.length >= 3 && password.toLowerCase().includes(localPart))
    return "Password must not contain your email.";
  if (new Set(password.toLowerCase()).size < 4)
    return "Password is too easy to guess.";
  if (password !== repeated) return "Passwords do not match.";
  return null;
}

// Empty after trimming or over the server's limit: why it cannot be sent, else null.
export function textProblem(text, maxLength) {
  const length = text.trim().length;
  if (length === 0) return "Write something first.";
  if (length > maxLength)
    return `At most ${maxLength} characters (now ${length}).`;
  return null;
}
