import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, X, ZoomIn } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/pilot';
import { clampCropOffsets, renderCroppedPhoto } from '../utils/photoProcessor';

const CROP_STAGE_WIDTH = 220;
const CROP_STAGE_HEIGHT = 264; // 5:6 passport ratio

interface PhotoCropModalProps {
  lang: Language;
  image: HTMLImageElement;
  onApply: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  lang,
  image,
  onApply,
  onCancel,
}) => {
  const f = TRANSLATIONS[lang].form;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
  });

  const srcWidth = image.naturalWidth || image.width;
  const srcHeight = image.naturalHeight || image.height;

  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }

    if ('closedBy' in HTMLDialogElement.prototype) return;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isInside) {
        dialog.close();
      }
    };

    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, []);

  const layout = clampCropOffsets(
    srcWidth,
    srcHeight,
    zoom,
    offsetX,
    offsetY,
    CROP_STAGE_WIDTH,
    CROP_STAGE_HEIGHT
  );

  const handleZoomChange = (nextZoom: number) => {
    const clamped = clampCropOffsets(
      srcWidth,
      srcHeight,
      nextZoom,
      offsetX,
      offsetY,
      CROP_STAGE_WIDTH,
      CROP_STAGE_HEIGHT
    );
    setZoom(nextZoom);
    setOffsetX(clamped.offsetX);
    setOffsetY(clamped.offsetY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: layout.offsetX,
      origOffsetY: layout.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    const clamped = clampCropOffsets(
      srcWidth,
      srcHeight,
      zoom,
      state.origOffsetX + dx,
      state.origOffsetY + dy,
      CROP_STAGE_WIDTH,
      CROP_STAGE_HEIGHT
    );
    setOffsetX(clamped.offsetX);
    setOffsetY(clamped.offsetY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId === e.pointerId) {
      dragStateRef.current.active = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleReset = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleApply = () => {
    const dataUrl = renderCroppedPhoto(image, {
      zoom,
      offsetX: layout.offsetX,
      offsetY: layout.offsetY,
      frameWidth: CROP_STAGE_WIDTH,
      frameHeight: CROP_STAGE_HEIGHT,
    });
    onApply(dataUrl);
  };

  const imgLeft = (CROP_STAGE_WIDTH - layout.scaledWidth) / 2 + layout.offsetX;
  const imgTop = (CROP_STAGE_HEIGHT - layout.scaledHeight) / 2 + layout.offsetY;

  return (
    <dialog
      ref={dialogRef}
      className="print-dialog photo-crop-dialog"
      aria-labelledby="photo-crop-title"
      onClose={onCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header" style={{ marginBottom: '8px' }}>
        <div>
          <h1 id="photo-crop-title">{f.photoCropTitle}</h1>
          <p className="profile-modal-subtitle">{f.photoCropHint}</p>
        </div>
        <button
          type="button"
          className="btn-danger-ghost"
          onClick={() => dialogRef.current?.close()}
          aria-label={f.photoCancel}
        >
          <X size={18} />
        </button>
      </div>

      <div className="photo-crop-stage-wrap">
        <div
          className="photo-crop-stage"
          style={{ width: `${CROP_STAGE_WIDTH}px`, height: `${CROP_STAGE_HEIGHT}px` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <img
            src={image.src}
            alt=""
            draggable={false}
            className="photo-crop-img"
            style={{
              width: `${layout.scaledWidth}px`,
              height: `${layout.scaledHeight}px`,
              transform: `translate(${imgLeft}px, ${imgTop}px)`,
            }}
          />
          <div className="photo-crop-guide" aria-hidden="true" />
        </div>
      </div>

      <div className="photo-crop-controls">
        <label className="photo-crop-zoom-label" htmlFor="photo-crop-zoom">
          <ZoomIn size={14} />
          <span>{f.photoZoom}</span>
        </label>
        <input
          id="photo-crop-zoom"
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => handleZoomChange(Number(e.target.value))}
          className="photo-crop-slider"
        />
        <span className="mono photo-crop-zoom-val">{zoom.toFixed(1)}×</span>
        <button type="button" className="btn btn-sm btn-ghost" onClick={handleReset}>
          <RotateCcw size={13} />
          <span>{f.photoReset}</span>
        </button>
      </div>

      <div className="photo-crop-actions">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => dialogRef.current?.close()}
        >
          {f.photoCancel}
        </button>
        <button type="button" className="btn btn-sm btn-primary" onClick={handleApply}>
          {f.photoApply}
        </button>
      </div>
    </dialog>
  );
};
