"""Tier 3 E2E Tests: Cross-Feature Combinations."""

from __future__ import annotations

import json
import re

from e2e import fixtures, locators
from e2e.helpers import E2ETestCase, SUITE_BASELINE, SUITE_M1_M4, suite, tier


@tier(3)
class TestTier3Combinations(E2ETestCase):
    @suite(SUITE_BASELINE)
    def test_01_preset_template_format_i18n_ats_and_html_download_combo(self) -> None:
        page = self.open_app()
        locators.lang_button(page, "ES").click()
        locators.template_select(page).select_option("faa-major")
        locators.preset_select(page).select_option("faa-b737-atp")
        locators.page_format_button(page, "Letter").click()

        locators.full_name_input(page).fill("CAPT. CARLOS MENDOZA")
        self.assertIn("CAPT. CARLOS MENDOZA", locators.preview_frame(page).locator("body").inner_text())

        locators.tab_ats_validator(page).click()
        self.assertRegex(page.locator("section.pane-right").inner_text(), r"Estructura|Aviación")

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        html_out = self.read_download_text(dl_info.value)
        self.assertIn("CAPT. CARLOS MENDOZA", html_out)
        self.assertIn("size: letter", html_out.lower())

    @suite(SUITE_BASELINE)
    def test_02_csv_logbook_plus_layout_reorder_plus_plaintext_sync(self) -> None:
        page = self.open_app()
        locators.form_section_btn(page, r"Flight Hours|Horas de Vuelo").click()
        locators.logbook_csv_input(page).set_input_files(
            {
                "name": "combo-logbook.csv",
                "mimeType": "text/csv",
                "buffer": fixtures.VALID_LOGBOOK_CSV.encode("utf-8"),
            }
        )

        locators.form_section_btn(page, r"Layout & Order|Diseño y Orden").click()
        move_up_btn = page.get_by_role("button", name=re.compile(r"Move section up.*Flight Hours|Subir sección.*Horas", re.I))
        if move_up_btn.count() > 0:
            move_up_btn.first.click()

        locators.tab_ats_plaintext(page).click()
        plaintext = locators.ats_plaintext_pre(page).inner_text()
        self.assertIn("13", plaintext)

    @suite(SUITE_M1_M4)
    def test_03_profile_switch_cover_letter_i18n_and_json_roundtrip(self) -> None:
        page = self.open_app()
        locators.full_name_input(page).fill("CAPT. PROFILE ONE")
        locators.doc_mode_cover_letter_btn(page).click()
        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("Air France")
        page.get_by_label(re.compile(r"Target (?:ATS )?Keywords|Palabras Clave (?:ATS )?Objetivo", re.I)).fill("A320, EASA ATPL")

        locators.lang_button(page, "ES").click()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export All|Exportar Todo|Export.*Workspace|Exportar.*espacio|Backup.*\.json", re.I)).first.click()
        backup_bytes = self.read_download_text(dl_info.value).encode("utf-8")

        locators.import_json_input(page).set_input_files(
            {"name": "roundtrip.json", "mimeType": "application/json", "buffer": backup_bytes}
        )
        modal.locator("li.profile-row").nth(1).wait_for(state="visible")
        page.reload(wait_until="domcontentloaded")
        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(store["lang"], "es")
        self.assertEqual(len(store["profiles"]), 2)
        self.assertEqual(store["profiles"][0]["coverLetter"]["companyName"], "Air France")

    @suite(SUITE_M1_M4)
    def test_04_v3_migration_plus_duplicate_plus_custom_html_isolation(self) -> None:
        v3_payload = fixtures.make_v3_workspace_payload(name="CAPT. MIGRATED COMBO", lang="en")
        page = self.open_app(seed_storage={"cv-pilot:workspace:v3": v3_payload})

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.get_by_role("button", name=re.compile(r"Duplicate|Duplicar", re.I)).first.click()
        page.keyboard.press("Escape")

        locators.tab_html_editor(page).click()
        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        page.keyboard.insert_text("<html><body><main><h1>CUSTOM CLONE ONLY</h1></main></body></html>")

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(store["profiles"]), 2)
        custom_flags = [p["isCustomHtml"] for p in store["profiles"]]
        self.assertIn(True, custom_flags)
        self.assertIn(False, custom_flags)

    @suite(SUITE_M1_M4)
    def test_05_cover_letter_template_and_page_format_sync_to_download(self) -> None:
        page = self.open_app()
        locators.template_select(page).select_option("cadet-frozen-atpl")
        locators.page_format_button(page, "Letter").click()
        locators.doc_mode_cover_letter_btn(page).click()
        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("Ryanair DAC")

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        html_out = self.read_download_text(dl_info.value)
        self.assertIn("Ryanair DAC", html_out)
        self.assertIn("size: letter", html_out.lower())
