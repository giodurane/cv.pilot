"""Tier 5 Adversarial E2E Tests: UI State-Sync, i18n, a11y, Responsive & XSS Edge Cases."""

from __future__ import annotations

import json

from e2e import locators
from e2e.helpers import E2ETestCase, SUITE_M1_M4, suite, tier


@tier(5)
class TestTier5AdversarialUI(E2ETestCase):
    # =========================================================================
    # State-Sync Edge Cases
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_01_cover_letter_clear_html_in_editor_must_sync_to_preview_and_ats(self) -> None:
        """Clearing all HTML in Cover Letter HTML editor must not silently revert preview to template HTML."""
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        locators.tab_html_editor(page).click()

        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        page.keyboard.press("Backspace")
        page.wait_for_timeout(250)

        preview_text = locators.preview_frame(page).locator("body").inner_text().strip()
        self.assertEqual(
            preview_text,
            "",
            f"Preview should be empty when Cover Letter HTML is cleared, got {len(preview_text)} chars",
        )

    @suite(SUITE_M1_M4)
    def test_02_creating_blank_profile_while_in_cover_letter_mode_seeds_defaults(self) -> None:
        """Creating/switching to a blank profile while already in Cover Letter mode should seed default letter."""
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.locator("#new-profile-name-input").fill("Blank Profile CL")
        modal.locator("#new-profile-seed-select").select_option("blank")
        modal.locator("#create-profile-btn").click()
        modal.locator("#close-profile-manager-btn").click()

        opening = page.locator("#cl-opening").input_value().strip()
        body = page.locator("#cl-body").input_value().strip()
        self.assertTrue(len(opening) > 0 and len(body) > 0, "Blank profile in Cover Letter mode should be seeded")

    @suite(SUITE_M1_M4)
    def test_03_language_switch_in_cover_letter_mode_translates_untouched_defaults(self) -> None:
        """Switching EN -> ES in Cover Letter mode should translate untouched default cover letter fields."""
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        sal_en = page.locator("#cl-salutation").input_value()
        self.assertIn("Dear", sal_en)

        locators.lang_button(page, "ES").click()
        sal_es = page.locator("#cl-salutation").input_value()
        self.assertNotIn("Dear", sal_es, f"Untouched salutation remained English after ES switch: {sal_es!r}")

    @suite(SUITE_M1_M4)
    def test_04_profile_rename_escape_cancels_inline_edit_without_closing_modal(self) -> None:
        """Pressing Escape while renaming a profile must cancel rename only and keep modal open."""
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        modal.locator("button[id^='rename-profile-']").first.click()
        rename_input = modal.locator("input[id^='rename-profile-input-']")
        rename_input.wait_for(state="visible")
        rename_input.fill("Temp Name")
        page.keyboard.press("Escape")

        self.assertTrue(modal.evaluate("d => d.open"), "Modal should stay open after Escape in inline rename")
        self.assertEqual(rename_input.count(), 0, "Inline rename input should close on Escape")

    # =========================================================================
    # Accessibility (a11y) Edge Cases
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_05_segmented_controls_expose_aria_pressed_state(self) -> None:
        """TopBar and Modal segmented toggle buttons must expose aria-pressed for screen readers."""
        page = self.open_app()
        self.assertEqual(page.locator("#lang-en-btn").get_attribute("aria-pressed"), "true")
        self.assertEqual(page.locator("#lang-es-btn").get_attribute("aria-pressed"), "false")
        self.assertEqual(page.locator("#format-a4-btn").get_attribute("aria-pressed"), "true")
        self.assertEqual(page.locator("#doc-mode-cv-btn").get_attribute("aria-pressed"), "true")
        self.assertEqual(page.locator("#profile-manager-btn").get_attribute("aria-haspopup"), "dialog")

    @suite(SUITE_M1_M4)
    def test_06_modal_close_restores_focus_to_trigger(self) -> None:
        """Closing ProfileManagerModal must restore keyboard focus to #profile-manager-btn."""
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.locator("#close-profile-manager-btn").click()
        modal.wait_for(state="hidden")

        active_id = page.evaluate("() => document.activeElement?.id || ''")
        self.assertEqual(active_id, "profile-manager-btn")

    # =========================================================================
    # Responsive / Touch Target Edge Cases
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_07_narrow_mobile_375_and_320_topbar_buttons_not_crushed(self) -> None:
        """Visible TopBar buttons at 320px and 375px must maintain >= 28px width and zero overflow."""
        for width, height in ((320, 568), (375, 667)):
            page = self.open_app(width=width, height=height)
            self.assert_no_horizontal_overflow(page)
            visible_btns = page.evaluate(
                """() => Array.from(document.querySelectorAll('header.topbar button'))
                    .filter(el => el.offsetParent !== null)
                    .map(el => ({ id: el.id, width: el.getBoundingClientRect().width }))"""
            )
            for btn in visible_btns:
                self.assertGreaterEqual(
                    btn["width"],
                    28,
                    f"Button {btn['id']!r} crushed to {btn['width']}px at {width}x{height}",
                )

    # =========================================================================
    # XSS & File-Import Security Edge Cases
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_08_cover_letter_xss_payload_escaped_in_preview(self) -> None:
        """HTML/script injection in Cover Letter form fields must be escaped, not executed or rendered as DOM."""
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        page.locator("#cl-companyName").fill('<img src=x onerror="window.__xss=1">Acme Air')
        page.locator("#cl-body").fill('<script>window.__xss=2</script>Safe flight operations.')

        frame = locators.preview_frame(page)
        self.assertEqual(frame.locator("img").count(), 0)
        self.assertEqual(frame.locator("script").count(), 0)
        self.assertIn("Acme Air", frame.locator("body").inner_text())

    @suite(SUITE_M1_M4)
    def test_09_json_import_prototype_pollution_guard(self) -> None:
        """Importing JSON backup with __proto__ keys must not pollute Object.prototype."""
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        malicious_json = json.dumps(
            {
                "app": "cv.pilot",
                "schemaVersion": 1,
                "exportedAt": "2026-12-03T00:00:00.000Z",
                "mode": "workspace",
                "activeProfileId": "p1",
                "profiles": [
                    {
                        "id": "p1",
                        "name": "Safe Profile",
                        "__proto__": {"polluted": True},
                    }
                ],
            }
        )
        locators.import_json_input(page).set_input_files(
            {"name": "proto.json", "mimeType": "application/json", "buffer": malicious_json.encode("utf-8")}
        )
        locators.toast(page).wait_for(state="visible")
        self.assertIsNone(page.evaluate("() => ({}).polluted ?? null"))
