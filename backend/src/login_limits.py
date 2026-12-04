"""
Limits failed logins: after MAX_FAILURES wrong passwords for one email within
WINDOW_SECONDS, further attempts for that email are refused until the oldest
failure leaves the window. Kept in memory: the app runs as one process, and a
restart clears the counts.
"""

import threading
import time
from collections import deque

MAX_FAILURES = 5
WINDOW_SECONDS = 15 * 60

_failures: dict[str, deque[float]] = {}
_lock = threading.Lock()  # endpoints run in several threads


def _recent(email: str, now: float) -> deque[float]:
    """Failures of the email still inside the window (older ones are dropped)."""

    times = _failures.get(email, deque())
    while times and times[0] <= now - WINDOW_SECONDS:
        times.popleft()
    return times


def retry_after(email: str, now: float | None = None) -> int | None:
    """Seconds until the email may try again, or None when it may try now."""

    now = time.monotonic() if now is None else now
    with _lock:
        times = _recent(email, now)
        if len(times) < MAX_FAILURES:
            return None
        return int(times[0] + WINDOW_SECONDS - now) + 1


def record_failure(email: str, now: float | None = None) -> None:
    now = time.monotonic() if now is None else now
    with _lock:
        times = _recent(email, now)
        times.append(now)
        _failures[email] = times


def clear(email: str) -> None:
    """A successful login forgets the earlier failures."""

    with _lock:
        _failures.pop(email, None)


def mask_email(email: str) -> str:
    """ "ala@x.pl" -> "a***@x.pl": enough to tell accounts apart in logs."""

    local, _, domain = email.partition("@")
    return f"{local[:1]}***@{domain}"
