import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileUp,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PILOT_PRESETS, TEMPLATES } from '../data/presets';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  CvProfile,
  Language,
  WorkspaceBackupImportResult,
} from '../types/pilot';

interface ProfileManagerModalProps {
  lang: Language;
  profiles: CvProfile[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string, seedOption: string) => void;
  onDuplicateProfile: (profileId: string) => void;
  onRenameProfile: (profileId: string, newName: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onExportWorkspaceJson: () => void;
  onExportActiveProfileJson: () => void;
  onImportJson: (jsonText: string, mode: 'merge' | 'replace') => WorkspaceBackupImportResult;
  onClose: () => void;
}

function isPointerOutside(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

function formatUpdatedAt(iso: string, lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const ProfileManagerModal: React.FC<ProfileManagerModalProps> = ({
  lang,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  onDuplicateProfile,
  onRenameProfile,
  onDeleteProfile,
  onExportWorkspaceJson,
  onExportActiveProfileJson,
  onImportJson,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const [newProfileName, setNewProfileName] = useState('');
  const [seedOption, setSeedOption] = useState('current');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importError, setImportError] = useState<string | null>(null);

  const pStr = TRANSLATIONS[lang].profiles;
  const toasts = TRANSLATIONS[lang].toasts;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }

    // Fallback for browsers without native closedby="any" support (e.g. Safari)
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isPointerOutside(e, dialog);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isPointerOutside(e, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateProfile(newProfileName, seedOption);
    setNewProfileName('');
  };

  const startRename = (profile: CvProfile) => {
    setEditingId(profile.id);
    setEditingName(profile.name);
  };

  const commitRename = (profileId: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameProfile(profileId, trimmed);
    }
    setEditingId(null);
  };

  const handleJsonFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const result = onImportJson(reader.result, importMode);
      if (result.ok) {
        setImportError(null);
      } else if (result.error === 'invalid_json') {
        setImportError(toasts.jsonImportInvalidJson);
      } else if (result.error === 'empty_profiles') {
        setImportError(toasts.jsonImportEmptyProfiles);
      } else {
        setImportError(toasts.jsonImportInvalidSchema);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <dialog
      ref={dialogRef}
      className="print-dialog profile-dialog"
      aria-labelledby="profile-manager-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header" style={{ marginBottom: '6px' }}>
        <div>
          <h1 id="profile-manager-title">{pStr.title}</h1>
          <p className="profile-modal-subtitle">{pStr.subtitle}</p>
        </div>
        <button
          id="close-profile-manager-btn"
          type="button"
          className="btn-danger-ghost"
          onClick={() => dialogRef.current?.close()}
          aria-label={pStr.close}
        >
          <X size={18} />
        </button>
      </div>

      <div className="profile-modal-body">
        {/* Saved profiles list */}
        <ul className="profile-list" aria-label={pStr.title}>
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfileId;
            const isEditing = editingId === profile.id;
            const templateMeta = TEMPLATES.find((tpl) => tpl.id === profile.templateId);
            const templateLabel = templateMeta?.shortName[lang] ?? profile.templateId;

            return (
              <li key={profile.id} className={`profile-row ${isActive ? 'active' : ''}`}>
                <div className="profile-row-info">
                  {isEditing ? (
                    <div className="profile-rename-inline">
                      <input
                        id={`rename-profile-input-${profile.id}`}
                        type="text"
                        className="input"
                        value={editingName}
                        autoFocus
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditingId(null);
                          } else if (e.key === 'Enter') {
                            e.preventDefault();
                            commitRename(profile.id);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => commitRename(profile.id)}
                        title={pStr.saveRenameBtn}
                      >
                        <Check size={13} />
                        <span>{pStr.saveRenameBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingId(null)}
                        title={pStr.cancelRenameBtn}
                      >
                        {pStr.cancelRenameBtn}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="profile-row-title-line">
                        <span className="profile-row-name">{profile.name}</span>
                        {isActive && <span className="profile-active-badge">{pStr.activeBadge}</span>}
                      </div>
                      <div className="profile-row-meta mono">
                        {templateLabel} · {profile.pageFormat} · {pStr.updatedAtLabel}:{' '}
                        {formatUpdatedAt(profile.updatedAt, lang)}
                      </div>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="profile-row-actions">
                    {!isActive && (
                      <button
                        id={`switch-profile-${profile.id}`}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setImportError(null);
                          onSwitchProfile(profile.id);
                        }}
                      >
                        {pStr.switchBtn}
                      </button>
                    )}
                    <button
                      id={`rename-profile-${profile.id}`}
                      type="button"
                      className="btn-icon-sm"
                      title={pStr.renameBtn}
                      aria-label={`${pStr.renameBtn}: ${profile.name}`}
                      onClick={() => startRename(profile)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      id={`duplicate-profile-${profile.id}`}
                      type="button"
                      className="btn-icon-sm"
                      title={pStr.duplicateBtn}
                      aria-label={`${pStr.duplicateBtn}: ${profile.name}`}
                      onClick={() => onDuplicateProfile(profile.id)}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      id={`delete-profile-${profile.id}`}
                      type="button"
                      className="btn-icon-sm profile-delete-btn"
                      disabled={profiles.length <= 1}
                      title={profiles.length <= 1 ? pStr.deleteDisabledTitle : pStr.deleteBtn}
                      aria-label={`${pStr.deleteBtn}: ${profile.name}`}
                      onClick={() => onDeleteProfile(profile.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Create new profile */}
        <form className="profile-create-box" onSubmit={handleCreateSubmit}>
          <div className="profile-box-grid">
            <div className="field">
              <label htmlFor="new-profile-name-input">{pStr.createBtn}</label>
              <input
                id="new-profile-name-input"
                type="text"
                className="input"
                placeholder={pStr.newProfilePlaceholder}
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="new-profile-seed-select">{pStr.seedLabel}</label>
              <select
                id="new-profile-seed-select"
                className="select-input"
                style={{ width: '100%', maxWidth: 'none', height: '36px' }}
                value={seedOption}
                onChange={(e) => setSeedOption(e.target.value)}
              >
                <option value="current">{pStr.seedCurrent}</option>
                <option value="blank">{pStr.seedBlank}</option>
                {PILOT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button id="create-profile-btn" type="submit" className="btn btn-primary btn-sm">
              <Plus size={13} />
              <span>{pStr.createBtn}</span>
            </button>
          </div>
        </form>

        {/* JSON Backup Export & Import */}
        <section className="profile-backup-box" aria-labelledby="backup-box-title">
          <h2 id="backup-box-title" className="profile-backup-title">
            {pStr.backupTitle}
          </h2>
          <p className="profile-backup-desc">{pStr.backupDesc}</p>

          <div className="profile-backup-actions">
            <div className="profile-backup-buttons">
              <button
                id="export-workspace-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onExportWorkspaceJson}
              >
                <Download size={13} />
                <span>{pStr.exportWorkspaceBtn}</span>
              </button>

              <button
                id="export-profile-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onExportActiveProfileJson}
              >
                <Download size={13} />
                <span>{pStr.exportProfileBtn}</span>
              </button>
            </div>

            <div className="profile-import-controls">
              <div className="segmented" role="group" aria-label={pStr.importModeLabel}>
                <button
                  id="import-mode-merge-btn"
                  type="button"
                  aria-pressed={importMode === 'merge'}
                  className={`segmented-btn ${importMode === 'merge' ? 'active' : ''}`}
                  onClick={() => {
                    setImportMode('merge');
                    setImportError(null);
                  }}
                >
                  {pStr.importMerge}
                </button>
                <button
                  id="import-mode-replace-btn"
                  type="button"
                  aria-pressed={importMode === 'replace'}
                  className={`segmented-btn ${importMode === 'replace' ? 'active' : ''}`}
                  onClick={() => {
                    setImportMode('replace');
                    setImportError(null);
                  }}
                >
                  {pStr.importReplace}
                </button>
              </div>

              <input
                ref={jsonInputRef}
                id="import-json-file-input"
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleJsonFileChange}
              />

              <button
                id="import-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => jsonInputRef.current?.click()}
              >
                <FileUp size={13} />
                <span>{pStr.importWorkspaceBtn}</span>
              </button>
            </div>
          </div>

          {importError && (
            <div className="inline-error-banner" role="alert">
              {importError}
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
};
