import { useEffect, useRef, useState } from "react";
import { htmlParts, renderAsText } from "../utils/domDemo";
import {
  MAX_DEMO_TEXT,
  checkNote,
  decodeBase64,
  decrypt,
  encodeBase64,
  encrypt,
  newAesKey,
  saveNote,
  sha256,
  tamper,
} from "../utils/cryptoDemo";

// Security project demo: everything runs in this browser, nothing is sent to
// the server, and the sample texts are not real secrets.

const FIELD =
  "w-full rounded-md bg-paper px-3 py-2 type-body text-ink outline-2 outline-transparent focus:outline-accent/40";
const VALUE = "font-mono type-caption text-ink break-all";

function Card({ title, children }) {
  return (
    <section className="rounded-md bg-card p-5 flex flex-col gap-3">
      <h2 className="type-item text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div>
      <p className="type-caption text-faint">{label}</p>
      <p className={VALUE}>{children}</p>
    </div>
  );
}

function HashCard() {
  const [text, setText] = useState("Lesson notes: closures keep variables.");
  const [hash, setHash] = useState("");
  const [remembered, setRemembered] = useState(null);

  useEffect(() => {
    let current = true;
    sha256(text).then((value) => current && setHash(value));
    return () => {
      current = false;
    };
  }, [text]);

  return (
    <Card title="1. SHA-256 and integrity">
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_DEMO_TEXT}
        rows={2}
        className={FIELD}
      />
      <Row label="SHA-256 now">{hash}</Row>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setRemembered(hash)}
          className="btn-secondary btn-sm"
        >
          Remember this hash
        </button>
        {remembered && (
          <span
            className={`type-label ${remembered === hash ? "text-accent" : "text-warn"}`}
          >
            {remembered === hash
              ? "Matches: the text was not changed"
              : "Changed: the hash is different"}
          </span>
        )}
      </div>
      {remembered && <Row label="Remembered hash">{remembered}</Row>}
      <p className="type-caption text-muted">
        A hash works one way and has no key: the text cannot be read back from
        it, and changing even one letter gives a completely different hash. That
        is how a hash shows that data was changed.
      </p>
    </Card>
  );
}

const NOTE_STATUS = {
  missing: "No note saved yet.",
  ok: "The note matches its hash.",
  changed: "The note was changed: its hash does not match.",
  broken: "The stored data is damaged (not valid JSON or fields missing).",
  unavailable: "This browser does not allow localStorage here.",
};

function StorageCard() {
  const [note, setNote] = useState("Example note for the demo");
  const [result, setResult] = useState(null);

  async function run(action) {
    try {
      if (action === "save") await saveNote(window.localStorage, note);
      setResult(await checkNote(window.localStorage));
    } catch {
      setResult({ status: "unavailable" });
    }
  }

  return (
    <Card title="2. Data in localStorage is not trusted">
      <input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={MAX_DEMO_TEXT}
        className={FIELD}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => run("save")}
          className="btn-secondary btn-sm"
        >
          Save note
        </button>
        <button
          type="button"
          onClick={() => run("check")}
          className="btn-secondary btn-sm"
        >
          Check stored note
        </button>
      </div>
      {result && (
        <p
          className={`type-label ${result.status === "ok" ? "text-accent" : "text-warn"}`}
        >
          {NOTE_STATUS[result.status]}
        </p>
      )}
      {result?.text !== undefined && (
        <Row label="Stored text">{result.text}</Row>
      )}
      <p className="type-caption text-muted">
        Try: save, then change the value in DevTools → Application → Local
        Storage and check again. Limit: whoever can change the note can also
        compute a new hash, so real protection needs a secret key (HMAC) or the
        server. That is why Doc keeps the login in an HttpOnly cookie, never in
        localStorage.
      </p>
    </Card>
  );
}

function Base64Card() {
  const [text, setText] = useState("password123");
  const encoded = encodeBase64(text);

  return (
    <Card title="3. Base64 is not encryption">
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_DEMO_TEXT}
        className={FIELD}
      />
      <Row label="Base64">{encoded}</Row>
      <Row label="Decoded back, no key needed">{decodeBase64(encoded)}</Row>
      <p className="type-caption text-muted">
        Base64 is an encoding: it only changes how bytes are written. Anyone can
        decode it, so it never protects a password or other secret.
      </p>
    </Card>
  );
}

function AesCard() {
  const [key, setKey] = useState(null);
  const [text, setText] = useState("Example note for the demo");
  const [sealed, setSealed] = useState(null);
  const [opened, setOpened] = useState(null);

  useEffect(() => {
    newAesKey().then(setKey);
  }, []);

  async function handleEncrypt() {
    setSealed(await encrypt(key, text));
    setOpened(null);
  }

  async function handleDecrypt() {
    try {
      setOpened({ ok: true, text: await decrypt(key, sealed) });
    } catch {
      setOpened({ ok: false });
    }
  }

  function handleTamper() {
    setSealed((prev) => ({ ...prev, ciphertext: tamper(prev.ciphertext) }));
    setOpened(null);
  }

  return (
    <Card title="4. Encryption with AES-GCM">
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_DEMO_TEXT}
        className={FIELD}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleEncrypt}
          disabled={!key}
          className="btn-secondary btn-sm"
        >
          Encrypt
        </button>
        <button
          type="button"
          onClick={handleDecrypt}
          disabled={!sealed}
          className="btn-secondary btn-sm"
        >
          Decrypt
        </button>
        <button
          type="button"
          onClick={handleTamper}
          disabled={!sealed}
          className="btn-secondary btn-sm"
        >
          Tamper (change one bit)
        </button>
      </div>
      {sealed && (
        <>
          <Row label="IV (random, 12 bytes)">{sealed.iv}</Row>
          <Row label="Ciphertext (Base64)">{sealed.ciphertext}</Row>
        </>
      )}
      {opened && (
        <p className={`type-label ${opened.ok ? "text-accent" : "text-warn"}`}>
          {opened.ok
            ? `Decrypted: ${opened.text}`
            : "Decryption failed: the data was changed or the key is wrong."}
        </p>
      )}
      <p className="type-caption text-muted">
        Plain text → encrypt with the key → ciphertext → decrypt with the same
        key → plain text. The 256-bit key was made in this browser, cannot be
        exported and disappears on reload; whoever has the key can read the
        data, so the key must be protected. Unlike a hash, encryption can be
        reversed, but only with the key. GCM also checks integrity: a changed
        ciphertext is refused.
      </p>
    </Card>
  );
}

function TextVsHtmlCard() {
  const [text, setText] = useState(`<img src=x onerror="alert('XSS')">`);
  const output = useRef(null);
  const parts = htmlParts(text);

  useEffect(() => {
    renderAsText(output.current, text);
  }, [text]);

  return (
    <Card title="5. Text vs HTML (XSS)">
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_DEMO_TEXT}
        className={FIELD}
      />
      <div>
        <p className="type-caption text-faint">
          How innerHTML would read it (not put on the page)
        </p>
        {parts.length === 0 ? (
          <p className={VALUE}>No HTML elements: plain text.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {parts.map((part, index) => (
              <li key={index} className={VALUE}>
                &lt;{part.tag}&gt;
                {part.tag === "script" && (
                  <span className="text-muted">
                    {" "}
                    not run when added by innerHTML, so attacks use onerror
                    instead
                  </span>
                )}
                {part.handlers.length > 0 && (
                  <span className="text-warn">
                    {" "}
                    with {part.handlers.join(", ")}: this code could run
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="type-caption text-faint">
          Shown with createElement + textContent
        </p>
        <div ref={output} className={VALUE} />
      </div>
      <p className="type-caption text-muted">
        innerHTML reads text as HTML, so a typed tag becomes a real element and
        its onerror code runs. textContent puts the same characters on the page
        as text. Doc never uses innerHTML: React inserts text the same way, and
        Markdown lessons are shown without raw HTML.
      </p>
    </Card>
  );
}

function SecurityDemoPage() {
  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-8 flex flex-col gap-4">
      <h1 className="type-title text-ink">Security demo</h1>
      <p className="type-body text-muted">
        Hashing, encoding and encryption with the browser&apos;s Web Crypto API.
        Everything runs here; nothing is sent to the server.
      </p>
      <HashCard />
      <StorageCard />
      <Base64Card />
      <AesCard />
      <TextVsHtmlCard />
      <section className="rounded-md border border-line p-5">
        <h2 className="type-item text-ink">Passwords in Doc</h2>
        <p className="type-body text-muted mt-2">
          Passwords are never stored as they are, in localStorage or with a fast
          hash like SHA-256. The server keeps only an Argon2id hash: a slow
          function with a random salt, so guessing is expensive. The OpenRouter
          key is encrypted on the server (Fernet), and the login token is stored
          only as its SHA-256.
        </p>
      </section>
    </div>
  );
}

export default SecurityDemoPage;
