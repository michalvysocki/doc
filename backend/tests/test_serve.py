import importlib

import pytest
from fastapi.testclient import TestClient

from src import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    """The production app serving a fake frontend build from a temporary folder."""

    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<p>index</p>")
    (tmp_path / "assets" / "app.js").write_text("console.log('app')")
    (tmp_path / "favicon.svg").write_text("<svg/>")
    monkeypatch.setenv("FRONTEND_DIST", str(tmp_path))
    # Imported here: serve.py reads FRONTEND_DIST when it loads.
    serve = importlib.reload(importlib.import_module("src.serve"))
    yield TestClient(serve.app)


def test_root_and_react_routes_get_index(client):
    for path in ["/", "/courses/abc", "/courses/abc/topics/1"]:
        response = client.get(path)
        assert response.status_code == 200
        assert response.text == "<p>index</p>"


def test_build_files_are_served(client):
    assert client.get("/assets/app.js").text == "console.log('app')"
    assert client.get("/favicon.svg").text == "<svg/>"


def test_api_is_under_prefix(client):
    # A body the API refuses before touching the database: the 422 comes from the API app.
    response = client.post("/api/auth/login", json={})
    assert response.status_code == 422


def test_api_docs_are_off_by_default(monkeypatch):
    monkeypatch.delenv("API_DOCS", raising=False)
    assert main.api_docs_urls() == {
        "docs_url": None,
        "redoc_url": None,
        "openapi_url": None,
    }


def test_api_docs_can_be_turned_on(monkeypatch):
    monkeypatch.setenv("API_DOCS", "on")
    assert main.api_docs_urls()["openapi_url"] == "/openapi.json"


def test_path_outside_build_gets_index(client):
    response = client.get("/..%2F..%2Fsrc%2Fmain.py")
    assert response.text == "<p>index</p>"


def test_security_headers_on_pages_files_and_api(client):
    # /api/no-such-path: an answer of the API app itself (404), with no database.
    for path in ["/", "/assets/app.js", "/api/no-such-path"]:
        headers = client.get(path).headers
        csp = headers["content-security-policy"]
        assert "script-src 'self'" in csp
        assert "frame-ancestors 'none'" in csp
        assert "object-src 'none'" in csp
        assert headers["x-content-type-options"] == "nosniff"
        assert headers["x-frame-options"] == "DENY"
        assert headers["referrer-policy"] == "strict-origin-when-cross-origin"
        assert "max-age=" in headers["strict-transport-security"]
