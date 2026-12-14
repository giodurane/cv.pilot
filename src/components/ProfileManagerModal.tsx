import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PILOT_PRESETS_META, TEMPLATES } from '../data/presets';
import { TRANSLATIONS } from '../i18n/translations';
import type { CvProfile, Language } from '../types/pilot';
import { slugifyFilename } from '../utils/printPdf';
import {
  MAX_PROFILE_IMPORT_BYTES,
  exportProfileToJson,
  importProfileFromJson,
} from '../utils/workspaceStore';

interface ProfileManagerModalProps {
  lang: Language;
  profiles: CvProfile[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string, seedOption: string) => void;
  onDuplicateProfile: (profileId: string) => void;
  onRenameProfile: (profileId: string, newName: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onImportProfile?: (profile: CvProfile) => void;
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
  onImportProfile,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newProfileName, setNewProfileName] = useState('');
  const [seedOption, setSeedOption] = useState('current');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const pStr = TRANSLATIONS[lang].profiles;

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

  const handleExportActiveProfile = () => {
    const target = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
    if (!target) return;
    const json = exportProfileToJson(target);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cv-pilot-profile-${slugifyFilename(target.name)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_PROFILE_IMPORT_BYTES) {
      setImportError(
        lang === 'es'
          ? 'El archivo supera el límite máximo permitido de 2 MB.'
          : 'The file exceeds the maximum allowed size of 2 MB.'
      );
      setImportSuccess(null);
      return;
    }

    try {
      const text = await file.text();
      const result = importProfileFromJson(text, lang);
      if (!result.ok) {
        setImportError(result.error);
        setImportSuccess(null);
        return;
      }

      setImportError(null);
      if (onImportProfile) {
        onImportProfile(result.profile);
        setImportSuccess(
          lang === 'es'
            ? `Perfil "${result.profile.name}" importado correctamente.`
            : `Profile "${result.profile.name}" imported successfully.`
        );
      } else {
        setImportSuccess(
          lang === 'es'
            ? `Perfil "${result.profile.name}" validado correctamente.`
            : `Profile "${result.profile.name}" validated successfully.`
        );
      }
    } catch {
      setImportError(
        lang === 'es'
          ? 'No se pudo leer el archivo JSON seleccionado.'
          : 'Unable to read the selected JSON file.'
      );
      setImportSuccess(null);
    }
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
                            if (e.nativeEvent.isComposing || e.keyCode === 229) {
                              return;
                            }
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
                        onClick={() => onSwitchProfile(profile.id)}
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
                {PILOT_PRESETS_META.map((preset) => (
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

        {/* JSON backup export / import */}
        <div className="profile-backup-box">
          <div className="profile-backup-title">
            {lang === 'es' ? 'Copia de seguridad local (JSON)' : 'Local JSON Backup'}
          </div>
          <p className="profile-backup-desc">
            {lang === 'es'
              ? 'Exporta el perfil activo o importa un perfil JSON validado localmente.'
              : 'Export the active profile or import a strictly validated local JSON profile.'}
          </p>
          <div className="profile-backup-actions">
            <div className="profile-backup-buttons">
              <button
                id="export-profile-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportActiveProfile}
              >
                <Download size={13} />
                <span>{lang === 'es' ? 'Exportar JSON' : 'Export JSON'}</span>
              </button>
              <button
                id="import-profile-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} />
                <span>{lang === 'es' ? 'Importar JSON' : 'Import JSON'}</span>
              </button>
              <input
                ref={fileInputRef}
                id="import-profile-json-input"
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportFileChange}
              />
            </div>
          </div>
          {importError && (
            <p
              role="alert"
              style={{
                marginTop: '8px',
                fontSize: '12px',
                color: '#b91c1c',
                fontWeight: 500,
              }}
            >
              {importError}
            </p>
          )}
          {importSuccess && (
            <p
              role="status"
              style={{
                marginTop: '8px',
                fontSize: '12px',
                color: '#15803d',
                fontWeight: 500,
              }}
            >
              {importSuccess}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
};
