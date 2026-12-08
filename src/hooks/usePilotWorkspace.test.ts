import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CvProfile, LayoutOptions } from '../types/pilot';
import { exportProfileToJson, loadWorkspaceStore } from '../utils/workspaceStore';
import { usePilotWorkspace, type UsePilotWorkspaceReturn } from './usePilotWorkspace';

function mountUsePilotWorkspace(): {
  getHook: () => UsePilotWorkspaceReturn;
  unmount: () => void;
} {
  const container = document.createElement('div');
  document.body.appendChild(container);
  let latest: UsePilotWorkspaceReturn | null = null;
  const showToast = vi.fn();

  function Harness() {
    latest = usePilotWorkspace({ showToast, defaultLang: 'en' });
    return null;
  }

  const root: Root = createRoot(container);
  act(() => {
    root.render(createElement(Harness));
  });

  return {
    getHook: () => {
      if (!latest) throw new Error('Hook did not mount');
      return latest;
    },
    unmount: () => {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

function buildRichProfileFixture(): CvProfile {
  const store = loadWorkspaceStore('en');
  const base = store.profiles[0];
  const customLayout: LayoutOptions = {
    density: 'spacious',
    sectionOrder: ['summary', 'licenses', 'hours', 'experience', 'otherExperience', 'education', 'certifications'],
    hiddenSections: ['certifications'],
  };

  return {
    ...base,
    id: 'imported-rich-profile',
    name: 'Imported Captain Profile',
    templateId: 'easa-classic',
    pageFormat: 'A4',
    htmlCode: '<!DOCTYPE html><html><body><h1>Captain CV</h1></body></html>',
    isCustomHtml: true,
    activePresetId: 'easa-captain-a320',
    layoutOptions: customLayout,
    coverLetter: {
      ...base.coverLetter,
      companyName: 'Iberia',
      subject: 'Direct Entry Captain A320',
      opening: 'Dear Flight Operations Team,',
      body: 'Experienced A320 Captain.',
    },
    coverLetterHtml: '<!DOCTYPE html><html><body><p>Dear Team</p></body></html>',
    isCustomCoverLetterHtml: true,
  };
}

describe('usePilotWorkspace.importProfileJson', () => {
  let unmountHook: (() => void) | null = null;

  beforeEach(() => {
    localStorage.clear();
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    unmountHook?.();
    unmountHook = null;
    vi.restoreAllMocks();
  });

  it('accepts ProfileExportEnvelope from exportProfileToJson and preserves all profile fields', () => {
    const mounted = mountUsePilotWorkspace();
    unmountHook = mounted.unmount;

    const fixture = buildRichProfileFixture();
    const envelopeJson = exportProfileToJson(fixture);

    let result: ReturnType<UsePilotWorkspaceReturn['importProfileJson']> | undefined;
    act(() => {
      result = mounted.getHook().importProfileJson(envelopeJson);
    });

    expect(result).toEqual({ ok: true, importedCount: 1 });
    const imported = mounted.getHook().activeProfile;
    expect(imported.name).toBe(fixture.name);
    expect(imported.templateId).toBe('easa-classic');
    expect(imported.pageFormat).toBe('A4');
    expect(imported.layoutOptions).toEqual(fixture.layoutOptions);
    expect(imported.htmlCode).toContain('Captain CV');
    expect(imported.isCustomHtml).toBe(true);
    expect(imported.activePresetId).toBe('easa-captain-a320');
    expect(imported.coverLetter.companyName).toBe('Iberia');
    expect(imported.coverLetterHtml).toContain('Dear Team');
    expect(imported.isCustomCoverLetterHtml).toBe(true);
  });

  it('preserves pageFormat, layoutOptions, htmlCode, and coverLetter for single CvProfile JSON', () => {
    const mounted = mountUsePilotWorkspace();
    unmountHook = mounted.unmount;

    const fixture = buildRichProfileFixture();
    let result: ReturnType<UsePilotWorkspaceReturn['importProfileJson']> | undefined;
    act(() => {
      result = mounted.getHook().importProfileJson(JSON.stringify(fixture));
    });

    expect(result).toEqual({ ok: true, importedCount: 1 });
    const imported = mounted.getHook().activeProfile;
    expect(imported.pageFormat).toBe('A4');
    expect(imported.layoutOptions).toEqual(fixture.layoutOptions);
    expect(imported.htmlCode).toContain('Captain CV');
    expect(imported.isCustomHtml).toBe(true);
    expect(imported.coverLetter.subject).toBe('Direct Entry Captain A320');
    expect(imported.coverLetterHtml).toContain('Dear Team');
    expect(imported.isCustomCoverLetterHtml).toBe(true);
    expect(imported.activePresetId).toBe('easa-captain-a320');
  });

  it('preserves all profile fields for schemaVersion 4 workspace JSON', () => {
    const mounted = mountUsePilotWorkspace();
    unmountHook = mounted.unmount;

    const fixture = buildRichProfileFixture();
    const workspaceJson = JSON.stringify({
      schemaVersion: 4,
      lang: 'en',
      activeProfileId: fixture.id,
      profiles: [fixture],
    });

    let result: ReturnType<UsePilotWorkspaceReturn['importProfileJson']> | undefined;
    act(() => {
      result = mounted.getHook().importProfileJson(workspaceJson);
    });

    expect(result).toEqual({ ok: true, importedCount: 1 });
    const imported = mounted.getHook().activeProfile;
    expect(imported.pageFormat).toBe('A4');
    expect(imported.layoutOptions).toEqual(fixture.layoutOptions);
    expect(imported.htmlCode).toContain('Captain CV');
    expect(imported.isCustomHtml).toBe(true);
    expect(imported.coverLetter.opening).toBe('Dear Flight Operations Team,');
    expect(imported.coverLetterHtml).toContain('Dear Team');
    expect(imported.isCustomCoverLetterHtml).toBe(true);
    expect(imported.activePresetId).toBe('easa-captain-a320');
  });

  it('strips unexpected properties at all levels and sanitizes htmlCode and coverLetterHtml', () => {
    const mounted = mountUsePilotWorkspace();
    unmountHook = mounted.unmount;

    const fixture = buildRichProfileFixture();
    const dirtyPayload = JSON.stringify({
      ...fixture,
      extraTop: 'should-be-stripped',
      htmlCode: '<div>Safe CV<script>alert(1)</script></div>',
      coverLetterHtml: '<p>Safe Letter<img src="x" onerror="alert(2)"></p>',
      layoutOptions: {
        ...fixture.layoutOptions,
        extraLayout: true,
      },
      coverLetter: {
        ...fixture.coverLetter,
        extraCover: 'bad',
      },
      pilotData: {
        ...fixture.pilotData,
        unexpectedProp: 'bad',
        personal: {
          ...fixture.pilotData.personal,
          unexpectedPersonal: 'bad',
        },
      },
    });

    let result: ReturnType<UsePilotWorkspaceReturn['importProfileJson']> | undefined;
    act(() => {
      result = mounted.getHook().importProfileJson(dirtyPayload);
    });

    expect(result).toEqual({ ok: true, importedCount: 1 });
    const imported = mounted.getHook().activeProfile as unknown as Record<string, unknown>;
    expect('extraTop' in imported).toBe(false);
    expect('extraLayout' in (imported.layoutOptions as Record<string, unknown>)).toBe(false);
    expect('extraCover' in (imported.coverLetter as Record<string, unknown>)).toBe(false);
    const pd = imported.pilotData as Record<string, unknown>;
    expect('unexpectedProp' in pd).toBe(false);
    expect('unexpectedPersonal' in (pd.personal as Record<string, unknown>)).toBe(false);
    expect(String(imported.htmlCode)).not.toContain('<script');
    expect(String(imported.coverLetterHtml)).not.toContain('onerror');
  });

  it('returns invalid-json or invalid-schema on malformed inputs', () => {
    const mounted = mountUsePilotWorkspace();
    unmountHook = mounted.unmount;

    expect(mounted.getHook().importProfileJson('{not valid json')).toEqual({
      ok: false,
      importedCount: 0,
      error: 'invalid-json',
    });

    expect(mounted.getHook().importProfileJson('{"schemaVersion":4,"profiles":[]}')).toEqual({
      ok: false,
      importedCount: 0,
      error: 'invalid-schema',
    });

    expect(mounted.getHook().importProfileJson('{"foo":"bar"}')).toEqual({
      ok: false,
      importedCount: 0,
      error: 'invalid-schema',
    });
  });
});
