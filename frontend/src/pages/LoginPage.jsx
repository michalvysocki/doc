import { useState } from "react";
import {
  MAX_EMAIL,
  MAX_PASSWORD,
  MIN_NEW_PASSWORD,
  isEmail,
  newPasswordProblem,
} from "../utils/validation";

const MODES = {
  login: {
    title: "Log in",
    submit: "Log in",
    switchText: "No account yet? Sign up",
  },
  register: {
    title: "Sign up",
    submit: "Create account",
    switchText: "Have an account? Log in",
  },
};

const INPUT =
  "w-full rounded-md bg-card px-3 py-2 type-body text-ink outline-2 outline-transparent focus:outline-accent/40";

function LoginPage({ auth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  // A rule broken before sending (only for a new account).
  const [formError, setFormError] = useState(null);
  const texts = MODES[mode];
  const isRegister = mode === "register";

  function handleSubmit(event) {
    event.preventDefault();
    if (isRegister) {
      const problem = !isEmail(email)
        ? "This does not look like an email address."
        : newPasswordProblem(email, password, repeated);
      setFormError(problem);
      if (problem) return;
    }
    auth.submit(mode, email, password);
  }

  function switchMode() {
    setMode(isRegister ? "login" : "register");
    setRepeated("");
    setFormError(null);
    auth.clearError();
  }

  const error = formError ?? auth.error;

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm flex flex-col gap-3"
      >
        <h1 className="type-title text-ink">{texts.title}</h1>
        <label className="flex flex-col gap-1 type-label text-ink">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            maxLength={MAX_EMAIL}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={INPUT}
          />
        </label>
        <label className="flex flex-col gap-1 type-label text-ink">
          Password
          <input
            type="password"
            required
            minLength={isRegister ? MIN_NEW_PASSWORD : 8}
            maxLength={MAX_PASSWORD}
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={INPUT}
          />
        </label>
        {isRegister && (
          <label className="flex flex-col gap-1 type-label text-ink">
            Repeat password
            <input
              type="password"
              required
              maxLength={MAX_PASSWORD}
              autoComplete="new-password"
              value={repeated}
              onChange={(event) => setRepeated(event.target.value)}
              className={INPUT}
            />
          </label>
        )}
        {error && <p className="type-caption text-warn">{error}</p>}
        <button
          type="submit"
          disabled={auth.isSubmitting}
          className="btn-primary justify-center"
        >
          {auth.isSubmitting ? "Please wait..." : texts.submit}
        </button>
        <button
          type="button"
          onClick={switchMode}
          className="type-caption text-muted hover:text-ink"
        >
          {texts.switchText}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
