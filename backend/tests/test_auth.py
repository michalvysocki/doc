import uuid

import pytest
from fastapi.testclient import TestClient

from src import login_limits, main
from src.users import EmailTakenError

USER_ID = uuid.uuid4()
CREDENTIALS = {"email": " Ala@X.pl ", "password": "correct horse"}


@pytest.fixture(autouse=True)
def no_failed_logins():
    login_limits._failures.clear()
    yield
    login_limits._failures.clear()


@pytest.fixture
def client(real_auth):
    return TestClient(main.app)


@pytest.fixture
def sessions(monkeypatch):
    """Fake session store: token -> user id."""

    store = {}

    def start(user_id):
        token = f"token-{len(store)}"
        store[token] = user_id
        return token

    monkeypatch.setattr(main, "start_session", start)
    monkeypatch.setattr(main, "session_user", store.get)
    monkeypatch.setattr(main, "end_session", lambda token: store.pop(token, None))
    return store


def test_register_logs_in_with_an_http_only_cookie(client, sessions, monkeypatch):
    created = []
    monkeypatch.setattr(
        main,
        "create_user",
        lambda email, password: created.append((email, password)) or USER_ID,
    )

    response = client.post("/auth/register", json=CREDENTIALS)

    assert response.status_code == 201
    assert response.json() == {"id": str(USER_ID), "email": "ala@x.pl"}
    assert created == [("Ala@X.pl", "correct horse")]
    cookie = response.headers["set-cookie"]
    assert cookie.startswith(f"{main.SESSION_COOKIE}=token-0")
    assert "HttpOnly" in cookie
    assert "SameSite=lax" in cookie
    assert sessions == {"token-0": USER_ID}


def test_register_with_taken_email_is_a_conflict(client, sessions, monkeypatch):
    def taken(email, password):
        raise EmailTakenError(email)

    monkeypatch.setattr(main, "create_user", taken)

    response = client.post("/auth/register", json=CREDENTIALS)

    assert response.status_code == 409
    assert "set-cookie" not in response.headers


@pytest.mark.parametrize(
    "body",
    [
        {"email": "not-an-email", "password": "correct horse"},
        {"email": "ala@x.pl", "password": "short"},
    ],
)
def test_register_rejects_bad_input(client, monkeypatch, body):
    monkeypatch.setattr(main, "create_user", pytest.fail)

    assert client.post("/auth/register", json=body).status_code == 422


@pytest.mark.parametrize(
    ("password", "reason"),
    [
        ("elevenchars", "Password must have at least 12 characters."),
        ("ala-ma-kota-123", "Password must not contain your email."),
        ("abababababab", "Password is too easy to guess."),
        ("Password1234", "Password is too easy to guess."),
    ],
)
def test_register_refuses_weak_passwords(client, monkeypatch, password, reason):
    monkeypatch.setattr(main, "create_user", pytest.fail)

    response = client.post(
        "/auth/register", json={"email": "ala@x.pl", "password": password}
    )

    assert response.status_code == 422
    assert response.json()["detail"] == reason
    assert password not in response.text


def test_login_still_accepts_older_8_character_passwords(client, monkeypatch):
    monkeypatch.setattr(main, "authenticate", lambda email, password: None)

    response = client.post(
        "/auth/login", json={"email": "ala@x.pl", "password": "8chars!!"}
    )

    assert response.status_code == 401


def test_refused_login_does_not_echo_the_password(client):
    response = client.post("/auth/login", json={"email": "x", "password": "tajne1"})

    assert response.status_code == 422
    assert "tajne1" not in response.text
    assert response.json()["detail"] == (
        "Email has a wrong format. Password must have at least 8 characters."
    )


def test_login_with_wrong_password_sets_no_cookie(client, sessions, monkeypatch):
    monkeypatch.setattr(main, "authenticate", lambda email, password: None)

    response = client.post("/auth/login", json=CREDENTIALS)

    assert response.status_code == 401
    assert "set-cookie" not in response.headers
    assert sessions == {}


def test_login_starts_a_session(client, sessions, monkeypatch):
    monkeypatch.setattr(main, "authenticate", lambda email, password: USER_ID)

    response = client.post("/auth/login", json=CREDENTIALS)

    assert response.status_code == 200
    assert response.json() == {"id": str(USER_ID), "email": "ala@x.pl"}
    assert sessions == {"token-0": USER_ID}


def test_sixth_failed_login_is_refused_without_checking_the_password(
    client, sessions, monkeypatch
):
    monkeypatch.setattr(main, "authenticate", lambda email, password: None)
    for _ in range(login_limits.MAX_FAILURES):
        assert client.post("/auth/login", json=CREDENTIALS).status_code == 401

    # Even the right password is not checked while the email is blocked.
    monkeypatch.setattr(main, "authenticate", pytest.fail)
    response = client.post("/auth/login", json=CREDENTIALS)

    assert response.status_code == 429
    assert int(response.headers["retry-after"]) > 0
    assert sessions == {}


def test_successful_login_clears_the_failures(client, sessions, monkeypatch):
    login_limits.record_failure("ala@x.pl")
    monkeypatch.setattr(main, "authenticate", lambda email, password: USER_ID)

    assert client.post("/auth/login", json=CREDENTIALS).status_code == 200
    assert login_limits.retry_after("ala@x.pl") is None
    assert "ala@x.pl" not in login_limits._failures


def test_block_ends_when_the_window_passes():
    for _ in range(login_limits.MAX_FAILURES):
        login_limits.record_failure("ala@x.pl", now=0)
    assert login_limits.retry_after("ala@x.pl", now=1) is not None
    assert login_limits.retry_after("ala@x.pl", now=login_limits.WINDOW_SECONDS) is None


def test_email_is_masked_in_logs():
    assert login_limits.mask_email("ala@x.pl") == "a***@x.pl"


def test_me_needs_a_valid_session(client, sessions, monkeypatch):
    monkeypatch.setattr(main, "user_email", lambda user_id: "ala@x.pl")

    assert client.get("/auth/me").status_code == 401
    client.cookies.set(main.SESSION_COOKIE, "unknown")
    assert client.get("/auth/me").status_code == 401

    sessions["valid"] = USER_ID
    client.cookies.set(main.SESSION_COOKIE, "valid")
    response = client.get("/auth/me")

    assert response.status_code == 200
    assert response.json() == {"id": str(USER_ID), "email": "ala@x.pl"}


def test_logout_ends_the_session_and_clears_the_cookie(client, sessions):
    sessions["valid"] = USER_ID
    client.cookies.set(main.SESSION_COOKIE, "valid")

    response = client.post("/auth/logout")

    assert response.status_code == 204
    assert sessions == {}
    assert response.headers["set-cookie"].startswith(f'{main.SESSION_COOKIE}=""')


@pytest.mark.parametrize(
    ("origin", "allowed"),
    [("http://localhost:5173", True), ("https://evil.example", False)],
)
def test_cors_allows_only_the_frontend(client, origin, allowed):
    response = client.options(
        "/auth/me",
        headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
    )

    assert (response.headers.get("access-control-allow-origin") == origin) is allowed
