import React, { useRef, useState } from 'react';
import { Camera, Trash2, User } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { Language, PilotCVData } from '../../types/pilot';
import { PhotoProcessError, validateAndReadPhoto } from '../../utils/photoProcessor';
import { PhotoCropModal } from '../PhotoCropModal';

interface PersonalSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const PersonalSection: React.FC<PersonalSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [cropImage, setCropImage] = useState<HTMLImageElement | null>(null);

  const updatePersonal = (field: keyof PilotCVData['personal'], value: string) => {
    onChange({ ...data, personal: { ...data.personal, [field]: value } });
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const decodedImg = await validateAndReadPhoto(file);
      setCropImage(decodedImg);
    } catch (err) {
      if (err instanceof PhotoProcessError) {
        if (err.code === 'invalid_format') setPhotoError(f.photoInvalidFormat);
        else if (err.code === 'too_large') setPhotoError(f.photoTooLarge);
        else setPhotoError(f.photoProcessError);
      } else {
        setPhotoError(f.photoProcessError);
      }
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleCropApply = (croppedDataUrl: string) => {
    setCropImage(null);
    onChange({
      ...data,
      personal: {
        ...data.personal,
        photo: croppedDataUrl,
        showPhoto: true,
      },
    });
  };

  const handleRemovePhoto = () => {
    setPhotoError(null);
    const nextPersonal = { ...data.personal };
    delete nextPersonal.photo;
    delete nextPersonal.showPhoto;
    onChange({ ...data, personal: nextPersonal });
  };

  const handleToggleShowPhoto = (checked: boolean) => {
    onChange({
      ...data,
      personal: {
        ...data.personal,
        showPhoto: checked,
      },
    });
  };

  const hasPhoto = Boolean(data.personal.photo);
  const showPhoto = data.personal.showPhoto !== false;

  return (
    <div>
      {cropImage && (
        <PhotoCropModal
          lang={lang}
          image={cropImage}
          onApply={handleCropApply}
          onCancel={() => setCropImage(null)}
        />
      )}
      <h2 className="form-section-title">{f.personalTitle}</h2>
      <p className="form-section-desc">{f.personalDesc}</p>

      <div className="photo-upload-card">
        <div className="photo-preview-box" aria-hidden="true">
          {hasPhoto ? (
            <img
              src={data.personal.photo}
              alt=""
              className={`photo-preview-img${showPhoto ? '' : ' is-dimmed'}`}
            />
          ) : (
            <User size={22} className="photo-preview-placeholder" />
          )}
        </div>

        <div className="photo-upload-body">
          <div className="photo-upload-header">
            <span className="photo-upload-title">{f.photoTitle}</span>
            <p className="photo-upload-hint">{f.photoHint}</p>
          </div>

          <div className="photo-upload-actions">
            <input
              ref={fileInputRef}
              id="f-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-sm"
              disabled={isProcessingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera size={13} />
              <span>{hasPhoto ? f.photoChange : f.photoUpload}</span>
            </button>

            {hasPhoto && (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={handleRemovePhoto}
                >
                  <Trash2 size={13} />
                  <span>{f.photoRemove}</span>
                </button>

                <label className="photo-toggle-label">
                  <input
                    type="checkbox"
                    checked={showPhoto}
                    onChange={(e) => handleToggleShowPhoto(e.target.checked)}
                  />
                  <span>{f.photoShowInCv}</span>
                </label>
              </>
            )}
          </div>

          {photoError && <p className="photo-upload-error">{photoError}</p>}
        </div>
      </div>

      <div className="field-grid">
        <div className="field field-full">
          <label htmlFor="f-fullName">{f.fullName}</label>
          <input
            id="f-fullName"
            name="fullName"
            className="input"
            autoComplete="name"
            enterKeyHint="next"
            value={data.personal.fullName}
            onChange={(e) => updatePersonal('fullName', e.target.value)}
            placeholder="CARLOS MENDOZA RUIZ"
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-rankTitle">{f.rankTitle}</label>
          <input
            id="f-rankTitle"
            name="rankTitle"
            className="input"
            autoComplete="organization-title"
            enterKeyHint="next"
            value={data.personal.rankTitle}
            onChange={(e) => updatePersonal('rankTitle', e.target.value)}
            placeholder="Senior First Officer — Airbus A320 Family | EASA ATPL(A)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-location">{f.location}</label>
          <input
            id="f-location"
            name="location"
            className="input"
            autoComplete="address-level2"
            enterKeyHint="next"
            value={data.personal.location}
            onChange={(e) => updatePersonal('location', e.target.value)}
            placeholder="Madrid (LEMD)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-phone">{f.phone}</label>
          <input
            id="f-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="next"
            className="input"
            value={data.personal.phone}
            onChange={(e) => updatePersonal('phone', e.target.value)}
            placeholder="+34 000 000 000"
          />
        </div>

        <div className="field">
          <label htmlFor="f-email">{f.email}</label>
          <input
            id="f-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            className="input"
            value={data.personal.email}
            onChange={(e) => updatePersonal('email', e.target.value)}
            placeholder="pilot@example.com"
          />
        </div>

        <div className="field">
          <label htmlFor="f-linkedin">{f.linkedin}</label>
          <input
            id="f-linkedin"
            name="linkedin"
            type="url"
            inputMode="url"
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            className="input"
            value={data.personal.linkedin}
            onChange={(e) => updatePersonal('linkedin', e.target.value)}
            placeholder="linkedin.com/in/pilot"
          />
        </div>

        <div className="field">
          <label htmlFor="f-nationality">{f.nationality}</label>
          <input
            id="f-nationality"
            name="nationality"
            autoComplete="country-name"
            enterKeyHint="next"
            className="input"
            value={data.personal.nationality}
            onChange={(e) => updatePersonal('nationality', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="f-availability">{f.availability}</label>
          <input
            id="f-availability"
            name="availability"
            enterKeyHint="next"
            className="input"
            value={data.personal.availability}
            onChange={(e) => updatePersonal('availability', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-rightToWork">{f.rightToWork}</label>
          <input
            id="f-rightToWork"
            name="rightToWork"
            enterKeyHint="next"
            className="input"
            value={data.personal.rightToWork}
            onChange={(e) => updatePersonal('rightToWork', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-summary">{f.summary}</label>
          <textarea
            id="f-summary"
            name="summary"
            className="textarea"
            rows={4}
            value={data.summary}
            onChange={(e) => onChange({ ...data, summary: e.target.value })}
            placeholder={f.summaryPlaceholder}
          />
        </div>
      </div>
    </div>
  );
};
