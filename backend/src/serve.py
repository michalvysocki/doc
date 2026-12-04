"""
Production entry point: one address serves the API under /api and the built
frontend everywhere else, so the login cookie stays first-party.
"""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.datastructures import MutableHeaders

from .main import app as api

FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", "/app/frontend_dist")).resolve()

# Content Security Policy: skąd przeglądarka może brać zasoby tej strony.
CSP_DIRECTIVES = (
    "default-src 'self'",  # domyślnie tylko ten sam adres
    "script-src 'self'",  # skrypty tylko z naszych plików, bez inline i eval
    "style-src 'self' 'unsafe-inline'",  # atrybuty style= (KaTeX, mapa, kod)
    "img-src 'self' data: https:",  # zewn. obrazy z lekcji (po kliknięciu)
    "font-src 'self' data:",  # fonty z paczki i wpisane w CSS
    "connect-src 'self'",  # fetch tylko do naszego /api
    "object-src 'none'",  # żadnych wtyczek (<object>, <embed>)
    "base-uri 'self'",  # <base> nie przekieruje linków
    "form-action 'self'",  # formularze tylko do nas
    "frame-ancestors 'none'",  # strona nie da się osadzić w ramce (clickjacking)
)
CONTENT_SECURITY_POLICY = "; ".join(CSP_DIRECTIVES)

SECURITY_HEADERS = {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    # Przeglądarka nie zgaduje typu pliku (np. obraz nie zostanie potraktowany jak HTML).
    "X-Content-Type-Options": "nosniff",
    # Do innych serwisów idzie tylko adres strony głównej, bez ścieżki z id kursu.
    "Referrer-Policy": "strict-origin-when-cross-origin",
    # Starszy odpowiednik frame-ancestors dla starszych przeglądarek.
    "X-Frame-Options": "DENY",
    # Aplikacja nie potrzebuje kamery, mikrofonu ani lokalizacji.
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    # Przez rok przeglądarka łączy się z tą domeną tylko przez HTTPS.
    "Strict-Transport-Security": "max-age=31536000",
}


class SecurityHeaders:
    """
    Dokleja SECURITY_HEADERS do każdej odpowiedzi (strony, pliki i /api).
    Działa na poziomie ASGI, więc nie przerywa strumieni NDJSON (czat, tworzenie
    kursu) ani zmiennych kontekstowych z kluczem użytkownika.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                for name, value in SECURITY_HEADERS.items():
                    headers.setdefault(name, value)
            await send(message)

        await self.app(scope, receive, send_with_headers)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(SecurityHeaders)
app.mount("/api", api)
app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str) -> FileResponse:
    """
    Returns a file from the frontend build, or index.html for any other path
    so that React Router shows the right page (e.g. /courses/<id> after a refresh).
    """
    file = (FRONTEND_DIST / path).resolve()
    if file.is_file() and file.is_relative_to(FRONTEND_DIST):
        return FileResponse(file)
    return FileResponse(FRONTEND_DIST / "index.html")
