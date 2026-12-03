"""Centralized resilient opaque-box locators for cv.pilot E2E tests."""

from __future__ import annotations

import re
from playwright.sync_api import FrameLocator, Locator, Page


def preview_frame(page: Page) -> FrameLocator:
    return page.frame_locator('iframe#cv-preview-iframe, iframe[title*="preview" i], iframe[title*="Vista previa" i]')


def preview_iframe_el(page: Page) -> Locator:
    return page.locator('iframe#cv-preview-iframe, iframe[title*="preview" i], iframe[title*="Vista previa" i]')


# --- TopBar Controls ---

def template_select(page: Page) -> Locator:
    return page.locator("#template-select")


def mobile_template_select(page: Page) -> Locator:
    return page.locator("#mobile-template-select")


def preset_select(page: Page) -> Locator:
    return page.locator("#preset-select")


def mobile_preset_select(page: Page) -> Locator:
    return page.locator("#mobile-preset-select")


def lang_button(page: Page, lang: str) -> Locator:
    group = page.get_by_role(
        "group",
        name=re.compile(r"Application and template language|Idioma de la aplicación y plantillas", re.I),
    )
    return group.get_by_role("button", name=re.compile(rf"^{re.escape(lang)}$", re.I))


def page_format_button(page: Page, fmt: str) -> Locator:
    group = page.get_by_role(
        "group",
        name=re.compile(r"Page format|Formato de página", re.I),
    )
    return group.get_by_role("button", name=re.compile(rf"^{re.escape(fmt)}$", re.I))


def ats_score_pill(page: Page) -> Locator:
    return page.locator("#ats-score-pill")


def export_pdf_btn(page: Page) -> Locator:
    return page.locator("#export-pdf-btn")


def download_html_btn(page: Page) -> Locator:
    return page.locator(".desktop-controls").get_by_role("button", name=re.compile(r"^\.HTML$", re.I))


def import_html_btn(page: Page) -> Locator:
    return page.locator(".desktop-controls").get_by_role("button", name=re.compile(r"^(Import|Importar)$", re.I))


def import_html_input(page: Page) -> Locator:
    return page.locator('header.topbar input[type="file"][accept*=".html"]')


def mobile_options_btn(page: Page) -> Locator:
    return page.locator("#mobile-options-btn")


def mobile_options_drawer(page: Page) -> Locator:
    return page.locator("#mobile-options-drawer")


# --- Navigation Tabs ---

def tab_pilot_form(page: Page) -> Locator:
    return page.get_by_role("tab", name=re.compile(r"Pilot Form|Formulario Piloto", re.I))


def tab_html_editor(page: Page) -> Locator:
    return page.get_by_role("tab", name=re.compile(r"HTML Editor|Editor HTML", re.I))


def tab_pdf_preview(page: Page) -> Locator:
    return page.get_by_role("tab", name=re.compile(r"PDF Preview|Vista Previa PDF", re.I))


def tab_ats_validator(page: Page) -> Locator:
    return page.get_by_role("tab", name=re.compile(r"ATS Validator|Validador ATS", re.I))


def tab_ats_plaintext(page: Page) -> Locator:
    return page.get_by_role("tab", name=re.compile(r"ATS Plain Text|Así lo lee un ATS", re.I))


def mobile_tab_btn(page: Page, label_re: str) -> Locator:
    return page.locator("nav.mobile-tab-strip").get_by_role("button", name=re.compile(label_re, re.I))


# --- Pilot Form Sections & Inputs ---

def form_section_btn(page: Page, label_re: str) -> Locator:
    return page.locator("nav.form-section-nav").get_by_role("button", name=re.compile(label_re, re.I))


def full_name_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Full Name|Nombre completo", re.I))


def headline_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Headline|Titular", re.I))


def location_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Location|Ubicación", re.I))


def email_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Email|Correo", re.I))


def summary_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Professional Summary|Resumen profesional", re.I))


def total_time_input(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"Total Time \(TT\)", re.I))


def import_csv_btn(page: Page) -> Locator:
    return page.locator("#import-logbook-csv-btn")


def logbook_csv_input(page: Page) -> Locator:
    return page.locator("#logbook-csv-input")


# --- HTML Editor ---

def cm_editor_content(page: Page) -> Locator:
    return page.locator("#html-code-editor .cm-content")


def regenerate_html_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Regenerate from form|Regenerar desde formulario|Sync HTML|Sincronizar HTML", re.I))


def copy_html_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Copy HTML|Copiar HTML", re.I))


# --- Preview & ATS ---

def ats_plaintext_pre(page: Page) -> Locator:
    return page.locator("#ats-plaintext-output")


def copy_plaintext_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Copy text|Copiar texto", re.I))


def preview_density_btn(page: Page, label_re: str) -> Locator:
    return page.locator(".preview-subbar").get_by_role("button", name=re.compile(label_re, re.I))


def preview_zoom_in_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Zoom in|Acercar", re.I))


def preview_zoom_out_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Zoom out|Alejar", re.I))


def preview_zoom_fit_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"^Fit$|^Ajustar$", re.I))


# --- Dialogs & Toast ---

def dialog(page: Page) -> Locator:
    return page.get_by_role("dialog")


def confirm_print_btn(page: Page) -> Locator:
    return page.locator("#confirm-print-pdf-btn")


def toast(page: Page) -> Locator:
    return page.get_by_role("status")


# --- M1-M3 Productivity Locators ---

def profiles_btn(page: Page) -> Locator:
    return page.locator("#profile-manager-btn, #mobile-profile-manager-btn").locator("visible=true").first


def profile_select(page: Page) -> Locator:
    return page.get_by_label(re.compile(r"^(Profile|Perfil|Active profile|Perfil activo)$", re.I))


def export_json_btn(page: Page) -> Locator:
    return page.get_by_role(
        "button",
        name=re.compile(r"(Export|Backup|Respaldo).*\.json|Exportar.*\.json|Export Backup|Exportar copia", re.I),
    )


def import_json_btn(page: Page) -> Locator:
    return page.get_by_role(
        "button",
        name=re.compile(r"(Import|Restore|Restaurar).*\.json|Importar.*\.json|Import Backup|Importar copia", re.I),
    )


def import_json_input(page: Page) -> Locator:
    return page.locator('input[type="file"][accept*=".json"]')


def doc_mode_cv_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"^CV$|Curriculum", re.I)).or_(
        page.get_by_role("tab", name=re.compile(r"^CV$", re.I))
    )


def doc_mode_cover_letter_btn(page: Page) -> Locator:
    return page.get_by_role("button", name=re.compile(r"Cover Letter|Carta", re.I)).or_(
        page.get_by_role("tab", name=re.compile(r"Cover Letter|Carta", re.I))
    )
