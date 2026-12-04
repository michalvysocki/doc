// Locally the API runs on its own port; the production build sets "/api" (same address as the page).
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export function fileContentUrl(fileUuid) {
  return `${API_URL}/files/${fileUuid}/content`;
}

// Shown when the server gives no message of its own.
const STATUS_MESSAGES = {
  413: "The file is too large.",
  429: "Too many attempts. Wait a moment and try again.",
  500: "Something went wrong on the server. Try again later.",
  502: "The AI service did not answer. Try again later.",
  503: "The server is not available right now. Try again later.",
};

async function responseError(response) {
  const errorData = await response.json().catch(() => ({}));
  if (typeof errorData.detail === "string") return new Error(errorData.detail);
  return new Error(
    STATUS_MESSAGES[response.status] ?? `Request failed (${response.status}).`,
  );
}

// Called when a request is refused because the login expired (set by useAuth).
let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// The login cookie is sent with every request (locally the API is on another port).
async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
    });
  } catch {
    // No answer at all (offline, server down): fetch only says "Failed to fetch".
    throw new Error(
      "Cannot reach the server. Check your connection and try again.",
    );
  }
  // /auth/ answers 401 on purpose (not logged in yet, wrong password).
  if (response.status === 401 && !path.startsWith("/auth/")) onUnauthorized?.();
  return response;
}

export async function fetchJson(path, options) {
  const response = await request(path, options);

  if (!response.ok) throw await responseError(response);

  if (response.status === 204) return null;

  return response.json();
}

// A damaged line of a stream becomes a readable error instead of a SyntaxError.
function parseEvent(line) {
  try {
    return JSON.parse(line);
  } catch {
    throw new Error("The server sent a damaged answer. Try again.");
  }
}

// Reads a response streamed as JSON lines (NDJSON) and calls onEvent for every line.
export async function streamJson(path, options, onEvent) {
  const response = await request(path, options);

  if (!response.ok) throw await responseError(response);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    // The last piece may be a line that has not fully arrived yet.
    buffer = lines.pop();
    for (const line of lines) {
      if (line.trim()) onEvent(parseEvent(line));
    }
  }
  if (buffer.trim()) onEvent(parseEvent(buffer));
}
