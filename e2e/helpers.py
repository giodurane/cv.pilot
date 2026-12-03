"""E2E server lifecycle, browser/context isolation, and test base class."""

from __future__ import annotations

import atexit
import json
import os
import re
import signal
import socket
import subprocess
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable, Optional

from playwright.sync_api import Browser, BrowserContext, ConsoleMessage, Download, Page, Playwright, sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_INDEX = ROOT_DIR / "dist" / "index.html"
DEFAULT_CHROME_PATH = "/usr/bin/google-chrome"
DEFAULT_PORT = 4173

THIRD_PARTY_NOISE_DOMAINS = (
    "gc.zgo.at",
    "goatcounter.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
)

SUITE_BASELINE = "baseline"
SUITE_M1_M4 = "m1_m4"


def suite(name: str) -> Callable[[Any], Any]:
    """Tag a test method or class with its suite ('baseline' or 'm1_m4')."""

    def decorator(obj: Any) -> Any:
        setattr(obj, "_e2e_suite", name)
        return obj

    return decorator


def tier(level: int) -> Callable[[Any], Any]:
    """Tag a test method or class with its tier (1, 2, 3, or 4)."""

    def decorator(obj: Any) -> Any:
        setattr(obj, "_e2e_tier", level)
        return obj

    return decorator


def is_third_party_noise(text: str) -> bool:
    """Return True if a console/network error belongs to external analytics or fonts."""
    lower = text.lower()
    return any(domain in lower for domain in THIRD_PARTY_NOISE_DOMAINS)


def find_free_port(preferred: int = DEFAULT_PORT) -> int:
    """Return preferred port if available, otherwise an ephemeral free port."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        if sock.connect_ex(("127.0.0.1", preferred)) != 0:
            return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class PreviewServer:
    """Manages `npx vite preview` in an isolated process group."""

    def __init__(self, port: Optional[int] = None, host: str = "127.0.0.1") -> None:
        self.host = host
        self.port = port if port is not None else find_free_port(DEFAULT_PORT)
        self.base_url = f"http://{self.host}:{self.port}/"
        self._proc: Optional[subprocess.Popen[bytes]] = None
        self._atexit_registered = False

    def start(self, timeout_seconds: float = 15.0) -> str:
        if not DIST_INDEX.is_file():
            raise FileNotFoundError(
                f"Missing build artifact: {DIST_INDEX}. Run `npm run build` before running E2E tests."
            )

        cmd = [
            "npx",
            "vite",
            "preview",
            "--host",
            self.host,
            "--port",
            str(self.port),
            "--strictPort",
            "--bypass-lock",
        ]
        self._proc = subprocess.Popen(
            cmd,
            cwd=str(ROOT_DIR),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            start_new_session=True,
        )
        if not self._atexit_registered:
            atexit.register(self.stop)
            self._atexit_registered = True

        deadline = time.monotonic() + timeout_seconds
        last_err: Optional[Exception] = None
        while time.monotonic() < deadline:
            if self._proc.poll() is not None:
                stderr_out = (self._proc.stderr.read() if self._proc.stderr else b"").decode("utf-8", errors="replace")
                raise RuntimeError(f"vite preview exited prematurely (code={self._proc.returncode}): {stderr_out}")
            try:
                with urllib.request.urlopen(self.base_url, timeout=1.0) as resp:
                    if resp.status == 200:
                        return self.base_url
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                last_err = exc
                time.sleep(0.2)

        self.stop()
        raise TimeoutError(f"vite preview did not respond with HTTP 200 within {timeout_seconds}s: {last_err}")

    def stop(self) -> None:
        proc = self._proc
        if proc is None:
            return
        self._proc = None
        if proc.poll() is None:
            try:
                pgid = os.getpgid(proc.pid)
                os.killpg(pgid, signal.SIGTERM)
                proc.wait(timeout=5.0)
            except (ProcessLookupError, subprocess.TimeoutExpired):
                try:
                    os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                except ProcessLookupError:
                    pass
                try:
                    proc.wait(timeout=2.0)
                except subprocess.TimeoutExpired:
                    pass
        for stream in (proc.stdout, proc.stderr):
            if stream is not None:
                try:
                    stream.close()
                except OSError:
                    pass


PRINT_STUB_SCRIPT = """
(() => {
  window.__e2ePrintCalls = 0;
  window.print = () => {
    window.__e2ePrintCalls += 1;
  };
  const origCreateElement = document.createElement.bind(document);
  document.createElement = function(tagName, options) {
    const el = origCreateElement(tagName, options);
    if (String(tagName).toLowerCase() === 'iframe') {
      el.addEventListener('load', () => {
        try {
          if (el.contentWindow) {
            el.contentWindow.print = () => {
              window.__e2ePrintCalls += 1;
            };
          }
        } catch (_) {}
      });
    }
    return el;
  };
})();
"""


class E2ETestCase(unittest.TestCase):
    """Base TestCase providing isolated Playwright browser contexts and error checks."""

    _playwright: Optional[Playwright] = None
    _browser: Optional[Browser] = None
    _own_server: Optional[PreviewServer] = None
    base_url: str = ""

    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        env_url = os.environ.get("E2E_BASE_URL", "").strip()
        if env_url:
            cls.base_url = env_url if env_url.endswith("/") else f"{env_url}/"
        else:
            cls._own_server = PreviewServer()
            cls.base_url = cls._own_server.start()

        chrome_path = os.environ.get("CHROME_PATH", DEFAULT_CHROME_PATH)
        headed = os.environ.get("E2E_HEADED", "").strip() in ("1", "true", "yes")
        cls._playwright = sync_playwright().start()
        cls._browser = cls._playwright.chromium.launch(
            executable_path=chrome_path,
            headless=not headed,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )

    @classmethod
    def tearDownClass(cls) -> None:
        try:
            if cls._browser is not None:
                cls._browser.close()
                cls._browser = None
        finally:
            if cls._playwright is not None:
                cls._playwright.stop()
                cls._playwright = None
            if cls._own_server is not None:
                cls._own_server.stop()
                cls._own_server = None
        super().tearDownClass()

    def setUp(self) -> None:
        super().setUp()
        self._contexts: list[BrowserContext] = []
        self._page_errors: list[str] = []
        self._console_errors: list[str] = []
        self._check_runtime_errors = True

    def tearDown(self) -> None:
        try:
            if self._check_runtime_errors:
                self.assertEqual(
                    self._page_errors,
                    [],
                    f"Unexpected first-party pageerror(s): {self._page_errors}",
                )
                self.assertEqual(
                    self._console_errors,
                    [],
                    f"Unexpected first-party console error(s): {self._console_errors}",
                )
        finally:
            for ctx in self._contexts:
                try:
                    ctx.close()
                except Exception:
                    pass
            self._contexts.clear()
            super().tearDown()

    def create_page(
        self,
        *,
        width: int = 1440,
        height: int = 900,
        stub_print: bool = True,
        reduced_motion: bool = False,
        seed_storage: Optional[dict[str, str]] = None,
    ) -> Page:
        assert self._browser is not None
        context = self._browser.new_context(
            viewport={"width": width, "height": height},
            accept_downloads=True,
            permissions=["clipboard-read", "clipboard-write"],
            reduced_motion="reduce" if reduced_motion else "no-preference",
        )
        self._contexts.append(context)
        context.route(
            re.compile(r"^https?://([^/]*\.)?(gc\.zgo\.at|goatcounter\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)/"),
            lambda route: route.abort(),
        )

        if stub_print:
            context.add_init_script(PRINT_STUB_SCRIPT)

        if seed_storage:
            payload_json = json.dumps(seed_storage)
            context.add_init_script(
                f"""
                (() => {{
                  const entries = {payload_json};
                  if (!window.sessionStorage.getItem('__e2e_seeded')) {{
                    for (const [k, v] of Object.entries(entries)) {{
                      window.localStorage.setItem(k, v);
                    }}
                    window.sessionStorage.setItem('__e2e_seeded', '1');
                  }}
                }})();
                """
            )

        page = context.new_page()
        page.set_default_timeout(10000)

        def on_pageerror(err: Exception) -> None:
            msg = str(err)
            if not is_third_party_noise(msg):
                self._page_errors.append(msg)

        def on_console(msg: ConsoleMessage) -> None:
            if msg.type != "error":
                return
            loc = msg.location.get("url", "") if isinstance(msg.location, dict) else ""
            text = msg.text or ""
            combined = f"{text} {loc}"
            if is_third_party_noise(combined):
                return
            if "favicon.ico" in combined:
                return
            # Ignore generic browser network-level resource failure messages caused by blocked external analytics/fonts
            if "Failed to load resource" in text and (not loc or is_third_party_noise(loc)):
                return
            self._console_errors.append(f"{text} ({loc})")

        page.on("pageerror", on_pageerror)
        page.on("console", on_console)
        return page

    def open_app(
        self,
        *,
        width: int = 1440,
        height: int = 900,
        stub_print: bool = True,
        reduced_motion: bool = False,
        seed_storage: Optional[dict[str, str]] = None,
    ) -> Page:
        page = self.create_page(
            width=width,
            height=height,
            stub_print=stub_print,
            reduced_motion=reduced_motion,
            seed_storage=seed_storage,
        )
        page.goto(self.base_url, wait_until="domcontentloaded")
        page.locator("header.topbar").wait_for(state="visible", timeout=20000)
        return page

    @staticmethod
    def read_download_text(download: Download) -> str:
        path = download.path()
        assert path is not None
        return Path(path).read_text(encoding="utf-8")

    @staticmethod
    def get_storage_item(page: Page, key: str) -> Optional[str]:
        return page.evaluate("(k) => window.localStorage.getItem(k)", key)

    @staticmethod
    def get_storage_json(page: Page, key: str) -> Any:
        raw = page.evaluate("(k) => window.localStorage.getItem(k)", key)
        if raw is None:
            return None
        return json.loads(raw)

    def assert_no_horizontal_overflow(self, page: Page, tolerance: int = 2) -> None:
        metrics = page.evaluate(
            "() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })"
        )
        self.assertLessEqual(
            metrics["scrollWidth"],
            metrics["innerWidth"] + tolerance,
            f"Horizontal overflow detected: scrollWidth={metrics['scrollWidth']} > innerWidth={metrics['innerWidth']}",
        )
