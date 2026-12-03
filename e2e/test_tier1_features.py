"""Tier 1 E2E Tests: Feature Coverage (>=5 tests per feature across all 10 feature areas)."""

from __future__ import annotations

import json
import re
from pathlib import Path

from e2e import fixtures, locators
from e2e.helpers import E2ETestCase, ROOT_DIR, SUITE_BASELINE, SUITE_M1_M4, suite, tier


@tier(1)
class TestTier1Features(E2ETestCase):
    # =========================================================================
    # 1. Core CV Form / Presets / Templates (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_01_core_cv_default_preset_and_form_sync_to_preview(self) -> None:
        page = self.open_app()
        name_input = locators.full_name_input(page)
        self.assertTrue(len(name_input.input_value()) > 0)

        new_name = "CAPT. MARCO ROSSI"
        name_input.fill(new_name)
        headline_input = locators.headline_input(page)
        headline_input.fill("A350 Captain | EASA ATPL(A)")

        frame = locators.preview_frame(page)
        self.assertIn(new_name, frame.locator("body").inner_text())
        self.assertIn("A350 Captain", frame.locator("body").inner_text())

    @suite(SUITE_BASELINE)
    def test_02_core_cv_switch_templates_updates_preview_structure(self) -> None:
        page = self.open_app()
        tpl_select = locators.template_select(page)
        frame_body = locators.preview_frame(page).locator("body")

        tpl_select.select_option("faa-major")
        faa_html = frame_body.inner_html()

        tpl_select.select_option("cadet-frozen-atpl")
        cadet_html = frame_body.inner_html()

        tpl_select.select_option("easa-classic")
        easa_html = frame_body.inner_html()

        self.assertNotEqual(faa_html, cadet_html)
        self.assertNotEqual(faa_html, easa_html)

    @suite(SUITE_BASELINE)
    def test_03_core_cv_load_sample_presets(self) -> None:
        page = self.open_app()
        preset_select = locators.preset_select(page)

        preset_select.select_option("faa-b737-atp")
        self.assertIn("737", locators.headline_input(page).input_value())
        self.assertIn("FAA", locators.preview_frame(page).locator("body").inner_text())

        preset_select.select_option("cadet-frozen-atpl")
        self.assertIn("ATPL", locators.preview_frame(page).locator("body").inner_text())

    @suite(SUITE_BASELINE)
    def test_04_core_cv_flight_hours_and_csv_logbook_import(self) -> None:
        page = self.open_app()
        locators.form_section_btn(page, r"Flight Hours|Horas de Vuelo").click()

        tt_input = locators.total_time_input(page)
        tt_input.fill("5,125")
        self.assertIn("5,125", locators.preview_frame(page).locator("body").inner_text())

        locators.logbook_csv_input(page).set_input_files(
            {
                "name": "logbook.csv",
                "mimeType": "text/csv",
                "buffer": fixtures.VALID_LOGBOOK_CSV.encode("utf-8"),
            }
        )
        toast_text = locators.toast(page).inner_text()
        self.assertRegex(toast_text, r"3|13")
        self.assertEqual(tt_input.input_value(), "13")

    @suite(SUITE_BASELINE)
    def test_05_core_cv_layout_section_visibility_and_reset(self) -> None:
        page = self.open_app()
        locators.form_section_btn(page, r"Layout & Order|Diseño y Orden").click()

        toggle_btn = page.get_by_role("button", name=re.compile(r"Professional Summary.*Visible|Resumen profesional.*Visible", re.I))
        toggle_btn.click()
        hidden_btn = page.get_by_role("button", name=re.compile(r"Professional Summary.*Hidden|Resumen profesional.*Oculto", re.I))
        hidden_btn.wait_for(state="visible")
        hidden_btn.click()
        toggle_btn.wait_for(state="visible")

        reset_btn = page.get_by_role("button", name=re.compile(r"Reset order|Restablecer orden", re.I))
        reset_btn.click()
        self.assertTrue(toggle_btn.is_visible())

    # =========================================================================
    # 2. HTML Editor (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_06_html_editor_displays_synced_html_from_form(self) -> None:
        page = self.open_app()
        pilot_name = locators.full_name_input(page).input_value()
        locators.tab_html_editor(page).click()

        editor = locators.cm_editor_content(page)
        editor.wait_for(state="visible")
        self.assertIn(pilot_name, editor.inner_text())
        self.assertTrue(page.get_by_text(re.compile(r"^(Synced|Sincronizado)$", re.I)).is_visible())

    @suite(SUITE_BASELINE)
    def test_07_html_editor_manual_edit_marks_custom_html_and_updates_preview(self) -> None:
        page = self.open_app()
        locators.tab_html_editor(page).click()

        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        custom_html = "<!DOCTYPE html><html><body><main><h1>CUSTOM CAPTAIN HTML</h1><p>EASA ATPL(A)</p></main></body></html>"
        page.keyboard.insert_text(custom_html)

        self.assertTrue(page.get_by_text(re.compile(r"Custom HTML|HTML personalizado", re.I)).is_visible())
        self.assertIn("CUSTOM CAPTAIN HTML", locators.preview_frame(page).locator("body").inner_text())

    @suite(SUITE_BASELINE)
    def test_08_html_editor_snippet_insertion(self) -> None:
        page = self.open_app()
        locators.tab_html_editor(page).click()
        before_text = locators.cm_editor_content(page).inner_text()

        snippet_btn = page.locator(".snippet-bar button").first
        snippet_btn.click()
        after_text = locators.cm_editor_content(page).inner_text()
        self.assertGreater(len(after_text), len(before_text))

    @suite(SUITE_BASELINE)
    def test_09_html_editor_regenerate_from_form_restores_sync(self) -> None:
        page = self.open_app()
        expected_name = locators.full_name_input(page).input_value()
        locators.tab_html_editor(page).click()

        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        page.keyboard.insert_text("<html><body><main><h1>TEMP OVERRIDE</h1></main></body></html>")
        self.assertIn("TEMP OVERRIDE", locators.preview_frame(page).locator("body").inner_text())

        locators.regenerate_html_btn(page).click()
        self.assertIn(expected_name, locators.preview_frame(page).locator("body").inner_text())
        self.assertTrue(page.get_by_text(re.compile(r"^(Synced|Sincronizado)$", re.I)).is_visible())

    @suite(SUITE_BASELINE)
    def test_10_html_editor_import_html_and_copy_button(self) -> None:
        page = self.open_app()
        locators.import_html_input(page).set_input_files(
            {
                "name": "elena-rojas.html",
                "mimeType": "text/html",
                "buffer": fixtures.VALID_IMPORT_HTML.encode("utf-8"),
            }
        )
        self.assertIn("CAPT. ELENA ROJAS", locators.preview_frame(page).locator("body").inner_text())

        locators.tab_html_editor(page).click()
        locators.copy_html_btn(page).click()
        locators.toast(page).wait_for(state="visible")

    # =========================================================================
    # 3. Live Preview & PDF/HTML Export (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_11_preview_page_format_a4_and_letter(self) -> None:
        page = self.open_app()
        locators.page_format_button(page, "Letter").click()
        self.assertIn("Letter", page.locator(".preview-subbar").inner_text())

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        html_text = self.read_download_text(dl_info.value)
        self.assertIn("size: letter", html_text.lower())

        locators.page_format_button(page, "A4").click()
        self.assertIn("A4", page.locator(".preview-subbar").inner_text())

    @suite(SUITE_BASELINE)
    def test_12_preview_density_and_zoom_controls(self) -> None:
        page = self.open_app()
        locators.preview_density_btn(page, r"Compact|Compacto").click()
        locators.preview_density_btn(page, r"Spacious|Amplio").click()
        locators.preview_density_btn(page, r"Standard|Estándar").click()

        locators.preview_zoom_in_btn(page).click()
        locators.preview_zoom_out_btn(page).click()
        locators.preview_zoom_fit_btn(page).click()
        self.assertTrue(locators.preview_iframe_el(page).is_visible())

    @suite(SUITE_BASELINE)
    def test_13_download_html_produces_valid_standalone_document(self) -> None:
        page = self.open_app()
        pilot_name = locators.full_name_input(page).input_value()

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        download = dl_info.value
        self.assertTrue(download.suggested_filename.endswith(".html"))
        content = self.read_download_text(download)
        self.assertIn("<!DOCTYPE html>", content)
        self.assertIn("@page", content)
        self.assertIn(pilot_name, content)

    @suite(SUITE_BASELINE)
    def test_14_export_pdf_opens_print_guide_modal_and_confirms_print(self) -> None:
        page = self.open_app()
        locators.export_pdf_btn(page).click()

        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        self.assertRegex(modal.inner_text(), r"Export 100% ATS Vector PDF|Exportar PDF Vectorial")

        locators.confirm_print_btn(page).click()
        modal.wait_for(state="hidden")
        page.wait_for_function("() => window.__e2ePrintCalls >= 1")
        self.assertGreaterEqual(page.evaluate("() => window.__e2ePrintCalls"), 1)

    @suite(SUITE_BASELINE)
    def test_15_export_pdf_skip_print_guide_persists(self) -> None:
        page = self.open_app()
        locators.export_pdf_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        modal.locator('input[type="checkbox"]').check()
        locators.confirm_print_btn(page).click()
        modal.wait_for(state="hidden")

        self.assertEqual(self.get_storage_item(page, "cv-pilot:skip-print-guide"), "true")

        before_calls = page.evaluate("() => window.__e2ePrintCalls")
        locators.export_pdf_btn(page).click()
        page.wait_for_function("(prev) => window.__e2ePrintCalls > prev", arg=before_calls)
        self.assertFalse(modal.is_visible())

    # =========================================================================
    # 4. ATS Inspector & Plain Text (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_16_ats_score_pill_opens_validator_tab(self) -> None:
        page = self.open_app()
        locators.ats_score_pill(page).click()
        self.assertEqual(locators.tab_ats_validator(page).get_attribute("aria-selected"), "true")
        self.assertTrue(page.locator('[aria-label*="ATS "]').first.is_visible())

    @suite(SUITE_BASELINE)
    def test_17_ats_validator_shows_categorized_checks_and_counters(self) -> None:
        page = self.open_app()
        locators.tab_ats_validator(page).click()
        pane_text = page.locator("section.pane-right").inner_text()
        self.assertRegex(pane_text, re.compile(r"passed|superadas|aprobadas", re.I))
        self.assertRegex(pane_text, re.compile(r"Structure|Estructura", re.I))
        self.assertRegex(pane_text, re.compile(r"Aviation|Airline|Aviación|Aerolínea", re.I))

    @suite(SUITE_BASELINE)
    def test_18_ats_validator_detects_aviation_keywords(self) -> None:
        page = self.open_app()
        locators.tab_ats_validator(page).click()
        pane_text = page.locator("section.pane-right").inner_text()
        self.assertRegex(pane_text, r"Detected Aviation Keywords|Palabras clave aeronáuticas")
        self.assertRegex(pane_text, r"ATPL|IFR|PIC|A320")

    @suite(SUITE_BASELINE)
    def test_19_ats_plaintext_tab_renders_extracted_cv_text(self) -> None:
        page = self.open_app()
        pilot_name = locators.full_name_input(page).input_value()
        locators.tab_ats_plaintext(page).click()

        pre = locators.ats_plaintext_pre(page)
        pre.wait_for(state="visible")
        self.assertIn(pilot_name, pre.inner_text())
        copy_btn = locators.copy_plaintext_btn(page)
        copy_btn.click()
        page.get_by_role("button", name=re.compile(r"Copied|Copiado", re.I)).wait_for(state="visible")

    @suite(SUITE_BASELINE)
    def test_20_ats_score_reacts_to_missing_critical_info(self) -> None:
        page = self.open_app()
        initial_score = int(re.search(r"\d+", locators.ats_score_pill(page).inner_text()).group(0))

        locators.tab_html_editor(page).click()
        editor = locators.cm_editor_content(page)
        editor.click()
        page.keyboard.press("ControlOrMeta+a")
        page.keyboard.insert_text("<html><body><p>Minimal text only</p></body></html>")

        new_score = int(re.search(r"\d+", locators.ats_score_pill(page).inner_text()).group(0))
        self.assertLess(new_score, initial_score)

    # =========================================================================
    # 5. EN|ES i18n (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_21_i18n_defaults_to_english_on_first_boot(self) -> None:
        page = self.open_app()
        self.assertEqual(page.evaluate("() => document.documentElement.lang"), "en")
        self.assertTrue(locators.tab_pilot_form(page).is_visible())
        self.assertIn("Pilot Form", locators.tab_pilot_form(page).inner_text())
        self.assertIn("Export PDF", locators.export_pdf_btn(page).inner_text())

    @suite(SUITE_BASELINE)
    def test_22_i18n_toggle_to_spanish_translates_shell_and_html_lang(self) -> None:
        page = self.open_app()
        locators.lang_button(page, "ES").click()

        self.assertEqual(page.evaluate("() => document.documentElement.lang"), "es")
        self.assertIn("Formulario Piloto", locators.tab_pilot_form(page).inner_text())
        self.assertIn("Vista Previa PDF", locators.tab_pdf_preview(page).inner_text())
        self.assertIn("Exportar PDF", locators.export_pdf_btn(page).inner_text())

    @suite(SUITE_BASELINE)
    def test_23_i18n_spanish_preset_and_ats_labels(self) -> None:
        page = self.open_app()
        locators.lang_button(page, "ES").click()
        locators.preset_select(page).select_option("faa-b737-atp")
        locators.tab_ats_validator(page).click()
        pane_text = page.locator("section.pane-right").inner_text()
        self.assertRegex(pane_text, r"Estructura|Aviación|Palabras clave")

    @suite(SUITE_BASELINE)
    def test_24_i18n_persists_across_reload(self) -> None:
        page = self.open_app()
        locators.lang_button(page, "ES").click()
        self.assertEqual(page.evaluate("() => document.documentElement.lang"), "es")

        page.reload(wait_until="domcontentloaded")
        page.locator("header.topbar").wait_for(state="visible")
        self.assertEqual(page.evaluate("() => document.documentElement.lang"), "es")
        self.assertIn("Formulario Piloto", locators.tab_pilot_form(page).inner_text())

    @suite(SUITE_BASELINE)
    def test_25_i18n_toggle_back_to_english(self) -> None:
        page = self.open_app()
        locators.lang_button(page, "ES").click()
        locators.lang_button(page, "EN").click()
        self.assertEqual(page.evaluate("() => document.documentElement.lang"), "en")
        self.assertIn("Pilot Form", locators.tab_pilot_form(page).inner_text())

    # =========================================================================
    # 6. Multi-Profile CRUD & Persistence / Migration (5 tests, M1/M3)
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_26_profiles_create_and_switch(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        modal.get_by_placeholder(re.compile(r"Profile name|Nombre del perfil", re.I)).fill("FAA Captain B737")
        modal.get_by_role("button", name=re.compile(r"Create|Crear|New|Nuevo", re.I)).click()

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertIsNotNone(store)
        self.assertEqual(store["schemaVersion"], 4)
        self.assertGreaterEqual(len(store["profiles"]), 2)

    @suite(SUITE_M1_M4)
    def test_27_profiles_duplicate_preserves_data_independently(self) -> None:
        page = self.open_app()
        locators.full_name_input(page).fill("CAPT. ORIGINAL")

        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.get_by_role("button", name=re.compile(r"Duplicate|Duplicar", re.I)).first.click()

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(store["profiles"]), 2)
        self.assertEqual(store["profiles"][1]["pilotData"]["personal"]["fullName"], "CAPT. ORIGINAL")

    @suite(SUITE_M1_M4)
    def test_28_profiles_rename_updates_ui_and_storage(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        modal.get_by_role("button", name=re.compile(r"Rename|Renombrar", re.I)).first.click()
        rename_input = modal.locator('input[type="text"]').first
        rename_input.fill("Iberia A350")
        modal.get_by_role("button", name=re.compile(r"Save|Guardar|Confirm|Confirmar", re.I)).first.click()

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        names = [p["name"] for p in store["profiles"]]
        self.assertIn("Iberia A350", names)

    @suite(SUITE_M1_M4)
    def test_29_profiles_delete_removes_non_last_profile(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        modal.get_by_role("button", name=re.compile(r"Duplicate|Duplicar", re.I)).first.click()

        delete_btns = modal.get_by_role("button", name=re.compile(r"Delete|Eliminar", re.I))
        self.assertEqual(delete_btns.count(), 2)
        delete_btns.last.click()

        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(store["profiles"]), 1)

    @suite(SUITE_M1_M4)
    def test_30_profiles_v3_to_v4_automatic_migration(self) -> None:
        v3_payload = fixtures.make_v3_workspace_payload(name="CAPT. LEGACY V3", lang="en")
        page = self.open_app(seed_storage={"cv-pilot:workspace:v3": v3_payload})

        self.assertEqual(locators.full_name_input(page).input_value(), "CAPT. LEGACY V3")
        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertIsNotNone(store)
        self.assertEqual(store["schemaVersion"], 4)
        self.assertEqual(store["profiles"][0]["pilotData"]["personal"]["fullName"], "CAPT. LEGACY V3")

    # =========================================================================
    # 7. JSON Backup Export / Import (5 tests, M1/M3)
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_31_json_export_workspace_backup_envelope(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export All|Exportar Todo|Export.*Workspace|Exportar.*espacio|Backup.*\.json", re.I)).first.click()
        data = json.loads(self.read_download_text(dl_info.value))
        self.assertEqual(data["app"], "cv.pilot")
        self.assertEqual(data["schemaVersion"], 1)
        self.assertEqual(data["mode"], "workspace")
        self.assertGreaterEqual(len(data["profiles"]), 1)

    @suite(SUITE_M1_M4)
    def test_32_json_export_single_profile_backup(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export.*Profile|Exportar.*perfil", re.I)).first.click()
        data = json.loads(self.read_download_text(dl_info.value))
        self.assertEqual(data["app"], "cv.pilot")
        self.assertEqual(data["mode"], "profile")
        self.assertEqual(len(data["profiles"]), 1)

    @suite(SUITE_M1_M4)
    def test_33_json_import_merge_adds_profiles_with_deduped_ids(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export All|Exportar Todo|Export.*Workspace|Exportar.*espacio|Backup.*\.json", re.I)).first.click()
        backup_bytes = self.read_download_text(dl_info.value).encode("utf-8")

        locators.import_json_input(page).set_input_files(
            {"name": "backup.json", "mimeType": "application/json", "buffer": backup_bytes}
        )
        modal.locator("li.profile-row").nth(1).wait_for(state="visible")
        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(len(store["profiles"]), 2)
        ids = [p["id"] for p in store["profiles"]]
        self.assertEqual(len(set(ids)), 2)

    @suite(SUITE_M1_M4)
    def test_34_json_import_replace_replaces_workspace(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export.*Profile|Exportar.*perfil", re.I)).first.click()
        backup_data = json.loads(self.read_download_text(dl_info.value))
        backup_data["profiles"][0]["name"] = "REPLACED PROFILE"

        modal.get_by_role("button", name=re.compile(r"Replace|Reemplazar", re.I)).click()

        locators.import_json_input(page).set_input_files(
            {
                "name": "replace.json",
                "mimeType": "application/json",
                "buffer": json.dumps(backup_data).encode("utf-8"),
            }
        )
        modal.locator("li.profile-row").filter(has_text="REPLACED PROFILE").wait_for(state="visible")
        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertEqual(store["profiles"][0]["name"], "REPLACED PROFILE")

    @suite(SUITE_M1_M4)
    def test_35_json_import_persists_after_reload(self) -> None:
        page = self.open_app()
        locators.profiles_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        with page.expect_download() as dl_info:
            modal.get_by_role("button", name=re.compile(r"Export.*Profile|Exportar.*perfil", re.I)).first.click()
        backup_data = json.loads(self.read_download_text(dl_info.value))
        backup_data["profiles"][0]["name"] = "PERSISTED BACKUP"

        locators.import_json_input(page).set_input_files(
            {
                "name": "persist.json",
                "mimeType": "application/json",
                "buffer": json.dumps(backup_data).encode("utf-8"),
            }
        )
        modal.locator("li.profile-row").filter(has_text="PERSISTED BACKUP").wait_for(state="visible")
        page.reload(wait_until="domcontentloaded")
        store = self.get_storage_json(page, "cv-pilot:workspace:v4")
        self.assertIn("PERSISTED BACKUP", [p["name"] for p in store["profiles"]])

    # =========================================================================
    # 8. ATS Cover Letter (5 tests, M2/M3)
    # =========================================================================

    @suite(SUITE_M1_M4)
    def test_36_cover_letter_mode_switcher_en_es(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        self.assertRegex(page.locator("section.pane-left").inner_text(), r"Cover Letter|Carta de presentación")

        locators.lang_button(page, "ES").click()
        self.assertRegex(page.locator("section.pane-left").inner_text(), r"Carta")

    @suite(SUITE_M1_M4)
    def test_37_cover_letter_form_edits_update_live_preview(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()

        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("Lufthansa CityLine")
        page.get_by_label(re.compile(r"Target Position|Role|Puesto", re.I)).fill("A320 First Officer")

        frame_text = locators.preview_frame(page).locator("body").inner_text()
        self.assertIn("Lufthansa CityLine", frame_text)
        self.assertIn("A320 First Officer", frame_text)

    @suite(SUITE_M1_M4)
    def test_38_cover_letter_target_keywords_ats_alignment(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()

        page.get_by_label(re.compile(r"Target (?:ATS )?Keywords|Palabras Clave (?:ATS )?Objetivo", re.I)).fill("EASA ATPL, A320, LVO, CRM")
        locators.tab_ats_validator(page).click()
        pane_text = page.locator("section.pane-right").inner_text()
        self.assertRegex(pane_text, r"EASA ATPL|A320|LVO|CRM")

    @suite(SUITE_M1_M4)
    def test_39_cover_letter_download_html_and_print_pdf(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("Swiss International Air Lines")

        with page.expect_download() as dl_info:
            locators.download_html_btn(page).click()
        html_text = self.read_download_text(dl_info.value)
        self.assertIn("Swiss International Air Lines", html_text)

        locators.export_pdf_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")
        locators.confirm_print_btn(page).click()
        page.wait_for_function("() => window.__e2ePrintCalls >= 1")

    @suite(SUITE_M1_M4)
    def test_40_cover_letter_persists_per_profile_across_reload(self) -> None:
        page = self.open_app()
        locators.doc_mode_cover_letter_btn(page).click()
        page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).fill("KLM Royal Dutch Airlines")

        page.reload(wait_until="domcontentloaded")
        locators.doc_mode_cover_letter_btn(page).click()
        self.assertEqual(
            page.get_by_label(re.compile(r"Company|Aerolínea|Empresa", re.I)).input_value(),
            "KLM Royal Dutch Airlines",
        )

    # =========================================================================
    # 9. iOS 27 UI & Responsive Layout (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_41_responsive_desktop_1440x900_no_overflow(self) -> None:
        page = self.open_app(width=1440, height=900)
        self.assertTrue(locators.tab_pilot_form(page).is_visible())
        self.assertTrue(locators.tab_pdf_preview(page).is_visible())
        self.assert_no_horizontal_overflow(page)

    @suite(SUITE_BASELINE)
    def test_42_responsive_mobile_390x844_tabs_and_drawer(self) -> None:
        page = self.open_app(width=390, height=844)
        self.assert_no_horizontal_overflow(page)

        opts_btn = locators.mobile_options_btn(page)
        self.assertTrue(opts_btn.is_visible())
        opts_btn.click()
        self.assertTrue(locators.mobile_options_drawer(page).is_visible())
        opts_btn.click()

        locators.mobile_tab_btn(page, r"^(Form|Formulario)$").click()
        self.assertTrue(locators.full_name_input(page).is_visible())

    @suite(SUITE_M1_M4)
    def test_43_ios27_liquid_glass_surfaces_and_capsule_controls(self) -> None:
        page = self.open_app()
        backdrop = page.evaluate(
            "() => getComputedStyle(document.querySelector('header.topbar')).backdropFilter"
        )
        self.assertTrue(backdrop and backdrop != "none", f"Expected glass backdrop-filter on topbar, got: {backdrop}")

    @suite(SUITE_M1_M4)
    def test_44_ios27_modal_escape_dismissal(self) -> None:
        page = self.open_app()
        locators.export_pdf_btn(page).click()
        modal = locators.dialog(page)
        modal.wait_for(state="visible")

        page.keyboard.press("Escape")
        modal.wait_for(state="hidden")
        self.assertFalse(modal.is_visible())

    @suite(SUITE_M1_M4)
    def test_45_ios27_reduced_motion_safety(self) -> None:
        page = self.open_app(reduced_motion=True)
        self.assertTrue(locators.export_pdf_btn(page).is_visible())
        self.assert_no_horizontal_overflow(page)

    # =========================================================================
    # 10. Constraints: GoatCounter, @giodurane, GPL-3.0, base: './', 0 errors (5 tests)
    # =========================================================================

    @suite(SUITE_BASELINE)
    def test_46_constraint_goatcounter_script_preserved(self) -> None:
        page = self.open_app()
        gc_attr = page.locator('script[data-goatcounter="https://giodurane.goatcounter.com/count"]').get_attribute("src")
        self.assertEqual(gc_attr, "https://gc.zgo.at/count.js")

    @suite(SUITE_BASELINE)
    def test_47_constraint_authorship_giodurane_link(self) -> None:
        page = self.open_app()
        author_link = page.locator("footer.pane-footer").get_by_role("link", name="@giodurane")
        self.assertTrue(author_link.is_visible())
        self.assertEqual(author_link.get_attribute("href"), "https://github.com/giodurane")

    @suite(SUITE_BASELINE)
    def test_48_constraint_gpl3_license_link(self) -> None:
        page = self.open_app()
        license_link = page.locator("footer.pane-footer").get_by_role("link", name=re.compile(r"GPL-3\.0", re.I))
        self.assertTrue(license_link.is_visible())
        self.assertEqual(
            license_link.get_attribute("href"),
            "https://github.com/giodurane/cv.pilot/blob/main/LICENSE",
        )

    @suite(SUITE_BASELINE)
    def test_49_constraint_relative_base_assets_in_dist(self) -> None:
        dist_html = (ROOT_DIR / "dist" / "index.html").read_text(encoding="utf-8")
        self.assertIn("./assets/", dist_html)
        self.assertNotIn('src="/assets/', dist_html)

    @suite(SUITE_BASELINE)
    def test_50_constraint_zero_first_party_console_or_page_errors(self) -> None:
        page = self.open_app()
        locators.tab_html_editor(page).click()
        locators.tab_ats_validator(page).click()
        locators.tab_ats_plaintext(page).click()
        locators.tab_pdf_preview(page).click()
        locators.tab_pilot_form(page).click()
        self.assertEqual(self._page_errors, [])
        self.assertEqual(self._console_errors, [])
