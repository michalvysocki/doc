// DOM/XSS demonstration for the security project.
//
// BEFORE (only in the report, never in the app):
//   container.innerHTML = "<p>" + text + "</p>";
// The browser reads the text as HTML, so <img src=x onerror=...> runs code.

// AFTER: the element and its text are made with the DOM; the browser never
// reads the text as HTML.
export function renderAsText(container, text) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  container.replaceChildren(paragraph);
}

// What innerHTML would build from this text. DOMParser makes a separate,
// inactive document: images do not load, scripts and onerror do not run.
export function htmlParts(text) {
  const doc = new DOMParser().parseFromString(text, "text/html");
  // A leading <script> lands in <head>, so both parts are searched.
  // Code can hide in on* attributes and in javascript: addresses.
  return [...doc.querySelectorAll("head *, body *")].map((element) => ({
    tag: element.tagName.toLowerCase(),
    handlers: element
      .getAttributeNames()
      .filter(
        (name) =>
          name.startsWith("on") ||
          /^\s*javascript:/i.test(element.getAttribute(name)),
      ),
  }));
}
