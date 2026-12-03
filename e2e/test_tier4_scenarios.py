"""Tier 4 E2E Tests: Real-World End-to-End Pilot Application Scenarios."""

from __future__ import annotations

import json
import re

from e2e import locators
from e2e.helpers import E2ETestCase, SUITE_BASELINE, SUITE_M1_M4, suite, tier


@tier(4)
class TestTier4Scenarios(E2ETestCase):
    @suite(SUITE_BASELINE)
    def test_01_scenario_airline_captain_easa_a4_en_application(self) -> None:
        """EASA A320 Captain prepares an A4 English CV, checks ATS >= 70, downloads HTML & triggers PDF."""
        page = self.open_app()
        locators.template_select(page).select_option("easa-classic")
        locators.page_format_button(page, "A4").click()
        locators.full_name_input(page).fill("CAPT. ALEJANDRO VEGA")
        locators.headline_input(page).fill("A320 Captain & TRI | EASA ATPL(A) | 7,800 hrs")
        locators.email_input(page).fill("alejandro.vega@airline.example")

        locators.form_section_btn(page, r"Flight Hours|Horas de Vuelo").click()
        locators.total_time_input(page).fill("7,800")

        frame_text = locators.preview_frame(page).locator("body").inner_text()
        self.assertIn("CAPT. ALEJANDRO VEGA", frame_text)
        self.assertIn("7,800", frame_text)

        score = int(re.search(r"\d+", locators.ats_score_pill(page).inner_text()).group(0))
        self.assertGreaterEqual(score, 70)

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        self.assertIn("CAPT. ALEJANDRO VEGA", self.read_download_text(dl_info.value))

        locators.export_pdf_btn(page).click()
        locators.confirm_print_btn(page).click()
        page.wait_for_function("() => window.__e2ePrintCalls >= 1")

    @suite(SUITE_BASELINE)
    def test_02_scenario_faa_major_letter_es_application(self) -> None:
        """FAA B737 Captain switches to Spanish UI, selects FAA Major + Letter, verifies ATS plain text."""
        page = self.open_app()
        locators.lang_button(page, "ES").click()
        locators.template_select(page).select_option("faa-major")
        locators.preset_select(page).select_option("faa-b737-atp")
        locators.page_format_button(page, "Letter").click()

        locators.full_name_input(page).fill("CAPT. SOFIA RAMIREZ")
        locators.tab_ats_plaintext(page).click()
        plaintext = locators.ats_plaintext_pre(page).inner_text()
        self.assertIn("CAPT. SOFIA RAMIREZ", plaintext)
        self.assertIn("737", plaintext)

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        self.assertIn("size: letter", self.read_download_text(dl_info.value).lower())

    @suite(SUITE_M1_M4)
    def test_03_scenario_cadet_atpl_multiprofile_backup_and_cover_letter(self) -> None:
        """Cadet creates a dedicated airline profile, writes tailored cover letter, backs up & restores JSON."""
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.get_by_placeholder(re.compile(r"Profile name|Nombre del perfil", re.I)).fill("Vueling Cadet 2026")
        modal.get_by_role("button", name=re.compile(r"Create|Crear|New|Nuevo", re.I)).click()
        page.keyboard.press("Escape")

        locators.template_select(page).select_option("cadet-frozen-atpl")
        locators.preset_select(page).select_option("cadet-frozen-atpl")
        locators.full_name_input(page).fill("LUCAS NAVARRO")

        locators.doc_mode_cover_letter_btn(page).click()
        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("Vueling Airlines")
        page.get_by_label(re.compile(r"Target Position|Role|Puesto", re.I)).fill("A320 Second Officer / Cadet")
        page.get_by_label(re.compile(r"Target (?:ATS )?Keywords|Palabras Clave (?:ATS )?Objetivo", re.I)).fill("Frozen ATPL, MCC, APS, A320")

        locators.profiles_btn(page).click()
        modal.wait_for(state="visible")
        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export All|Exportar Todo|Export.*Workspace|Exportar.*espacio|Backup.*\.json", re.I)).first.click()
        backup_json = json.loads(self.read_download_text(dl_info.value))
        self.assertEqual(backup_json["app"], "cv.pilot")
        self.assertTrue(any(p["name"] == "Vueling Cadet 2026" for p in backup_json["profiles"]))

    @suite(SUITE_BASELINE)
    def test_04_scenario_mobile_pilot_quick_edit_and_pdf_export(self) -> None:
        """Pilot on 390x844 mobile edits name, checks ATS tab, opens options drawer, and triggers PDF."""
        page = self.open_app(width=390, height=844)
        self.assert_no_horizontal_overflow(page)

        locators.mobile_tab_btn(page, r"^(Form|Formulario)$").click()
        locators.full_name_input(page).fill("FO. DANIEL TORRES")

        locators.mobile_tab_btn(page, r"^(Preview|Vista Previa)$").click()
        self.assertIn("FO. DANIEL TORRES", locators.preview_frame(page).locator("body").inner_text())

        locators.mobile_options_btn(page).click()
        self.assertTrue(locators.mobile_options_drawer(page).is_visible())
        locators.mobile_options_btn(page).click()

        locators.export_pdf_btn(page).click()
        locators.confirm_print_btn(page).click()
        page.wait_for_function("() => window.__e2ePrintCalls >= 1")
        self.assert_no_horizontal_overflow(page)
