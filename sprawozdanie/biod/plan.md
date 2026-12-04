# BiOD – plan projektu „Audyt bezpieczeństwa…” na aplikacji Doc

Stan bazowy: commit `7958532` (4.12.2026). Dowody PRZED: `sprawozdanie/biod/dowody/przed/`
(pytest 442 passed, nagłówki lokalne i serve.py przez TestClient, 422 z echem hasła, 12×401 bez blokady,
npm audit 14 podatności, npm outdated, skan sekretów).

## Inwentaryzacja (skrót)
- Frontend: React 19.3, Vite 8.2.1, Tailwind 4.3.3 (+ @tailwindcss/typography z GitHuba, bez wersji),
  react-router 8.5.0, react-markdown 10 + remark-gfm + remark-math + rehype-katex/katex 0.19.0,
  react-syntax-highlighter 16 (PrismLight), @xyflow/react 12, lucide-react, fonty @fontsource (lokalnie, bez CDN).
  Brak CDN → SRI nie dotyczy (wszystko w paczce Vite z tego samego originu).
- Backend: FastAPI, SQLAlchemy 2 (zapytania parametryzowane, brak SQL z f-stringów), Alembic, argon2-cffi (Argon2id),
  cryptography (Fernet), llama-index, markitdown, pypdf, requests, uvicorn. Baza PostgreSQL 17 + pgvector.
- Formularze/pola: logowanie/rejestracja (email, hasło), cel kursu (textarea, brak maxLength!), pliki (input file),
  czat (input, brak maxLength!), odpowiedź na zadanie, cel kursu (edycja, maxLength 4000), „O mnie” (maxLength 2000),
  klucz OpenRouter (password + pattern).
- Przechowywanie: brak localStorage/sessionStorage; cookie `doc_session` (HttpOnly, SameSite=Lax, Secure na prod, 30 dni),
  w bazie SHA-256 tokenu.
- Renderowanie HTML: brak dangerouslySetInnerHTML/innerHTML; react-markdown bez rehype-raw (surowy HTML nie jest
  renderowany), domyślny urlTransform, SafeLink (rel), SafeImage (zewn. obrazy po kliknięciu – PSB), KaTeX trust=false;
  SourcesList: allowlist http/https; wiadomości użytkownika jako tekst.
- Dane: e-mail (osobowe), hasło (poufne, Argon2id), klucz OpenRouter (poufne, Fernet), „O mnie” (osobowe/zwykłe),
  pliki użytkownika i rozmowy (potencjalnie poufne), kursy/lekcje (zwykłe), token sesji (poufne).

## Problemy (kandydaci) – ✔ = prawdziwa poprawka w kodzie
1. ✔ Brak nagłówków bezpieczeństwa i CSP (A02)
2. ✔ /api/docs, /api/redoc, /api/openapi.json publiczne na produkcji (A02)
3. ✔ Brak limitu nieudanych logowań (A07) + brak logowania takich zdarzeń (A09)
4. ✔ Błąd 422 odsyła wpisane dane, w tym hasło (`"input":"1"`), a front pokazuje „Request failed: 422” (A10/A04)
5. ✔ Słaba polityka haseł: tylko 8–256, brak hasło≠e-mail, brak powtórzenia (A07)
6. ✔ Brak limitów długości w polach frontu: czat, cel kursu, e-mail, hasło (A06)
7. ✔ Szczegóły techniczne błędów OpenRouter przekazywane klientowi (A10)
8. ✔ Obrazy Dockera bez przypiętych wersji (`uv:latest`, `node:24`, `python:3.12`) (A03)
9. ✔/użytkownik: @tailwindcss/typography z gałęzi GitHuba (A03); npm audit: 14 (1 critical, 6 high) (A03)
10. użytkownik: klucz OpenRouter w historii publicznego repo (commit 218b67a, 27.03.2026) – sprawdzić unieważnienie (A04/A02)
11. opcjonalnie ✔: MODEL/EMBEDDING_MODEL bez kontroli przy starcie (A02/A10)

## RegExp (limit długości przed dopasowaniem)
- E-mail (logowanie/rejestracja), ≤255
- Klucz OpenRouter `^sk-or-v1-[0-9a-f]{64}$`, ≤80 (front i backend)
- UUID w ścieżce /courses/:id, /topics/:id, ≤36 (front, przed zapytaniem)
- (zapas) nazwa pliku + allowlist rozszerzeń, ≤255

## Reguły JS
- rejestracja: powtórzone hasło = hasło; hasło nie zawiera e-maila / jego części lokalnej
- czat/cel kursu/odpowiedź: po trim niepuste, ≤ limit (licznik znaków)
- klucz/UUID/e-mail: RegExp + komunikat; (istniejące: rozmiar, liczba, duplikaty plików)

## Demo kryptografii
Strona /security-demo: SHA-256 (Web Crypto), integralność (przed/po), localStorage + skrót (wykrycie zmiany,
ograniczenie: atakujący przeliczy skrót), Base64 ≠ szyfrowanie, AES-GCM 256 (losowy IV, klucz nieeksportowalny,
zmiana bajtu szyfrogramu → błąd deszyfrowania).

## Testy: pytest (backend) + `node --test` (bez instalacji) dla walidacji frontu + testy ręczne w przeglądarce.

## Kroki
0 dowody PRZED ✔ · 1 nagłówki+CSP · 2 docs off · 3 handler 422 + komunikaty frontu · 4 limit logowań + logi ·
5 polityka haseł · 6 validation.js (RegExp + reguły) + maxLength · 7 błędy OpenRouter · 8 supply chain ·
9 security demo · 10 DOM/XSS PRZED/PO · 11 walidacja HTML/CSS/konsola · 12 testy i dowody PO · 13 raport + README
