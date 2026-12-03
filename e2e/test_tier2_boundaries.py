"""Tier 2 E2E Tests: Boundary & Corner Cases across feature areas."""

from __future__ import annotations

import json
import re

from e2e import fixtures, locators
from e2e.helpers import E2ETestCase, SUITE_BASELINE, SUITE_M1_M4, suite, tier


@tier(2)
class TestTier2Boundaries(E2ETestCase):
    # =========================================================================
    # Core CV / Form / CSV / HTML Boundaries
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_01_empty_full_name_and_summary_handled_gracefully(self) -> None:
        page = self.open_app()
        locators.full_name_input(page).fill("")
        locators.summary_input(page).fill("")
        self.assertTrue(locators.preview_iframe_el(page).is_visible())
        locators.tab_ats_validator(page).click()
        self.assertRegex(page.locator("section.pane-right").inner_text(), r"ATS")

    @suite(SUITE_BASELINE)
    def test_02_oversized_summary_field_does_not_crash_or_overflow(self) -> None:
        page = self.open_app()
        long_summary = " ".join(["IFR EASA ATPL A320 Captain"] * 120)
        locators.summary_input(page).fill(long_summary)
        self.assertIn("IFR EASA ATPL A320 Captain", locators.preview_frame(page).locator("body").inner_text())
        self.assert_no_horizontal_overflow(page)

    @suite(SUITE_BASELINE)
    def test_03_invalid_logbook_csv_shows_empty_toast_without_overwriting_hours(self) -> None:
        page = self.open_app()
        locators.form_section_btn(page, r"Flight Hours|Horas de Vuelo").click()
        tt_input = locators.total_time_input(page)
        tt_input.fill("4,250")

        locators.logbook_csv_input(page).set_input_files(
            {
                "name": "bad.csv",
                "mimeType": "text/csv",
                "buffer": fixtures.INVALID_LOGBOOK_CSV.encode("utf-8"),
            }
        )
        locators.toast(page).wait_for(state="visible")
        self.assertEqual(tt_input.input_value(), "4,250")

    @suite(SUITE_BASELINE)
    def test_04_unsafe_html_import_sanitizes_scripts_and_inline_handlers(self) -> None:
        page = self.open_app()
        locators.import_html_input(page).set_input_files(
            {
                "name": "unsafe.html",
                "mimeType": "text/html",
                "buffer": fixtures.UNSAFE_IMPORT_HTML.encode("utf-8"),
            }
        )
        frame = locators.preview_frame(page)
        frame_body = frame.locator("body")
        self.assertIn("CAPT. SANITIZED TEST", frame_body.inner_text())
        self.assertEqual(frame.locator("script").count(), 0)
        self.assertEqual(frame.locator("[onload], [onclick]").count(), 0)

    @suite(SUITE_BASELINE)
    def test_05_empty_html_in_editor_triggers_ats_errors_without_crash(self) -> None:
        page = self.open_app()
        locators.tab_html_editor(page).click()
        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        page.keyboard.press("Backspace")

        locators.tab_ats_validator(page).click()
        pane_text = page.locator("section.pane-right").inner_text()
        self.assertRegex(pane_text, r"0|Errors|Errores")

    # =========================================================================
    # Multi-Profile & JSON Backup Boundaries (M1/M3)
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_06_deleting_last_remaining_profile_is_blocked(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        delete_btns = modal.get_by_role("button", name=re.compile(r"Delete|Eliminar", re.I))
        if delete_btns.count() > 0:
            self.assertTrue(delete_btns.first.is_disabled())

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(store["profiles"]), 1)

    @suite(SUITE_M1_M4)
    def test_07_blank_profile_name_rejected_or_sanitized(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        name_field = modal.get_by_placeholder(re.compile(r"Profile name|Nombre del perfil", re.I))
        name_field.fill("   ")
        create_btn = modal.get_by_role("button", name=re.compile(r"Create|Crear|New|Nuevo", re.I))
        if create_btn.is_enabled():
            create_btn.click()

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        for prof in store["profiles"]:
            self.assertTrue(len(prof["name"].strip()) > 0)

    @suite(SUITE_M1_M4)
    def test_08_malformed_json_import_rejected_with_error_feedback(self) -> None:
        page = self.open_app()
        before_store = self.get_storage_json(page, "cv-pilot:workspace:v4")

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        locators.import_json_input(page).set_input_files(
            {
                "name": "malformed.json",
                "mimeType": "application/json",
                "buffer": fixtures.make_malformed_json().encode("utf-8"),
            }
        )
        locators.toast(page).wait_for(state="visible")
        after_store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(after_store["profiles"]), len(before_store["profiles"]))

    @suite(SUITE_M1_M4)
    def test_09_invalid_schema_json_import_rejected(self) -> None:
        page = self.open_app()
        before_store = self.get_storage_json(page, "cv-pilot:workspace:v4")

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        locators.import_json_input(page).set_input_files(
            {
                "name": "bad-schema.json",
                "mimeType": "application/json",
                "buffer": fixtures.make_invalid_schema_json().encode("utf-8"),
            }
        )
        locators.toast(page).wait_for(state="visible")
        after_store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(after_store["profiles"], before_store["profiles"])

    @suite(SUITE_M1_M4)
    def test_10_empty_profiles_json_import_rejected(self) -> None:
        page = self.open_app()
        before_store = self.get_storage_json(page, "cv-pilot:workspace:v4")

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        locators.import_json_input(page).set_input_files(
            {
                "name": "empty-profiles.json",
                "mimeType": "application/json",
                "buffer": fixtures.make_empty_profiles_json().encode("utf-8"),
            }
        )
        locators.toast(page).wait_for(state="visible")
        after_store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(after_store["profiles"]), len(before_store["profiles"]))

    # =========================================================================
    # Cover Letter & Responsive Viewport Boundaries
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_11_cover_letter_empty_fields_and_empty_target_keywords(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()

        page.get_by_label(re.compile(r"Body|Cuerpo", re.I)).fill("")
        page.get_by_label(re.compile(r"Target (?:ATS )?Keywords|Palabras Clave (?:ATS )?Objetivo", re.I)).fill("")

        locators.tab_ats_validator(page).click()
        self.assertRegex(page.locator("section.pane-right").inner_text(), r"ATS")

    @suite(SUITE_M1_M4)
    def test_12_cover_letter_oversized_body_renders_without_overflow(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()

        long_body = " ".join(["Safety CRM EASA ATPL A320 Line Operations."] * 100)
        page.get_by_label(re.compile(r"Body|Cuerpo", re.I)).fill(long_body)
        self.assertIn("Safety CRM", locators.preview_frame(page).locator("body").inner_text())
        self.assert_no_horizontal_overflow(page)

    @suite(SUITE_BASELINE)
    def test_13_tablet_768x1024_no_horizontal_overflow(self) -> None:
        page = self.open_app(width=768, height=1024)
        self.assert_no_horizontal_overflow(page)
        locators.mobile_tab_btn(page, r"^(Form|Formulario)$").click()
        self.assert_no_horizontal_overflow(page)
        locators.mobile_tab_btn(page, r"^ATS(\s+\d+)?$").click()
        self.assert_no_horizontal_overflow(page)

    @suite(SUITE_BASELINE)
    def test_14_mobile_390x844_all_tabs_zero_overflow(self) -> None:
        page = self.open_app(width=390, height=844)
        for tab_re in (r"^(Preview|Vista Previa)$", r"^(Form|Formulario)$", r"^HTML$", r"^ATS(\s+\d+)?$", r"ATS Text|Texto ATS"):
            locators.mobile_tab_btn(page, tab_re).click()
            self.assert_no_horizontal_overflow(page)

    @suite(SUITE_BASELINE)
    def test_15_corrupted_v3_localstorage_falls_back_cleanly(self) -> None:
        page = self.open_app(seed_storage={"cv-pilot:workspace:v3": "{corrupted-json"})
        self.assertTrue(len(locators.full_name_input(page).input_value()) > 0)
        self.assertTrue(locators.preview_iframe_el(page).is_visible())
