#!/usr/bin/env python3
"""CLI runner for cv.pilot opaque-box Playwright E2E test suite."""

from __future__ import annotations

import argparse
import fnmatch
import os
import sys
import unittest
from pathlib import Path
from typing import Iterable

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from e2e.helpers import PreviewServer, SUITE_BASELINE, SUITE_M1_M4  # noqa: E402


def iter_tests(suite_obj: unittest.TestSuite) -> Iterable[unittest.TestCase]:
    for item in suite_obj:
        if isinstance(item, unittest.TestSuite):
            yield from iter_tests(item)
        else:
            yield item


def get_test_attr(test: unittest.TestCase, attr: str, default: object = None) -> object:
    method_name = getattr(test, "_testMethodName", "")
    method = getattr(test, method_name, None)
    if method is not None and hasattr(method, attr):
        return getattr(method, attr)
    if hasattr(test.__class__, attr):
        return getattr(test.__class__, attr)
    return default


def filter_tests(
    discovered: unittest.TestSuite,
    *,
    suite_filter: str,
    tier_filter: str,
    pattern: str | None,
) -> unittest.TestSuite:
    selected = unittest.TestSuite()
    for test in iter_tests(discovered):
        test_suite = get_test_attr(test, "_e2e_suite", SUITE_M1_M4)
        test_tier = get_test_attr(test, "_e2e_tier", None)

        if suite_filter == SUITE_BASELINE and test_suite != SUITE_BASELINE:
            continue
        if tier_filter != "all" and str(test_tier) != tier_filter:
            continue
        if pattern:
            test_id = test.id()
            method_name = getattr(test, "_testMethodName", "")
            if not (
                fnmatch.fnmatch(test_id.lower(), f"*{pattern.lower()}*")
                or fnmatch.fnmatch(method_name.lower(), f"*{pattern.lower()}*")
            ):
                continue
        selected.addTest(test)
    return selected


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run cv.pilot Playwright E2E tests.")
    parser.add_argument(
        "--suite",
        choices=("baseline", "all"),
        default="all",
        help="Filter tests by compatibility suite ('baseline' or 'all'). Default: all.",
    )
    parser.add_argument(
        "--tier",
        choices=("1", "2", "3", "4", "5", "all"),
        default="all",
        help="Filter tests by tier (1, 2, 3, 4, 5, or all). Default: all.",
    )
    parser.add_argument(
        "--base-url",
        default=None,
        help="Use an already-running preview URL instead of starting `vite preview`.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=None,
        help="Port for `vite preview` (defaults to 4173 if free, else an ephemeral free port).",
    )
    parser.add_argument(
        "--headed",
        action="store_true",
        help="Run Chrome in headed mode instead of headless.",
    )
    parser.add_argument(
        "--pattern",
        default=None,
        help="Filter test names by substring/glob pattern.",
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="List matching tests and exit without running.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv if argv is not None else sys.argv[1:])

    loader = unittest.TestLoader()
    discovered = loader.discover(start_dir=str(ROOT_DIR / "e2e"), pattern="test_*.py", top_level_dir=str(ROOT_DIR))
    selected = filter_tests(
        discovered,
        suite_filter=args.suite,
        tier_filter=args.tier,
        pattern=args.pattern,
    )

    tests_list = list(iter_tests(selected))
    if args.list:
        for test in tests_list:
            t_suite = get_test_attr(test, "_e2e_suite", SUITE_M1_M4)
            t_tier = get_test_attr(test, "_e2e_tier", "?")
            print(f"[tier={t_tier} suite={t_suite}] {test.id()}")
        print(f"Total selected: {len(tests_list)}")
        return 0

    if not tests_list:
        print("No tests matched the given filters.", file=sys.stderr)
        return 1

    if args.headed:
        os.environ["E2E_HEADED"] = "1"

    env_base_url = (args.base_url or os.environ.get("E2E_BASE_URL", "")).strip()
    server: PreviewServer | None = None

    try:
        if env_base_url:
            os.environ["E2E_BASE_URL"] = env_base_url
            print(f"[e2e] Using external base URL: {env_base_url}")
        else:
            server = PreviewServer(port=args.port)
            url = server.start()
            os.environ["E2E_BASE_URL"] = url
            print(f"[e2e] Started vite preview at {url}")

        print(f"[e2e] Running {len(tests_list)} test(s) (suite={args.suite}, tier={args.tier})")
        runner = unittest.TextTestRunner(verbosity=2)
        result = runner.run(selected)
        return 0 if result.wasSuccessful() else 1
    finally:
        if server is not None:
            server.stop()
            print("[e2e] Stopped vite preview server.")


if __name__ == "__main__":
    raise SystemExit(main())
