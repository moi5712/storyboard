import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { getAvatarSwatches, isPresetAvatarColor } from '../design/colors';
import { ColorSwatchPicker, Label } from './ui';
import { MediaRemoveButton } from './MediaRemoveButton';
import { MAX_COVER_BYTES, readCoverImageFile } from '../lib/projectCover';

interface ProjectCoverFieldsProps {
  themeColor: string;
  coverImage?: string;
  onThemeColorChange: (hex: string) => void;
  onCoverImageChange: (dataUrl: string | undefined) => void;
}

export function ProjectCoverFields({
  themeColor,
  coverImage,
  onThemeColorChange,
  onCoverImageChange,
}: ProjectCoverFieldsProps) {
  const [coverError, setCoverError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [swatchColor, setSwatchColor] = useState(() =>
    isPresetAvatarColor(themeColor) ? themeColor : getAvatarSwatches()[0]!.value
  );
  const [customColor, setCustomColor] = useState(themeColor);
  const [useCustomColor, setUseCustomColor] = useState(() => !isPresetAvatarColor(themeColor));

  useEffect(() => {
    const isCustom = !isPresetAvatarColor(themeColor);
    setUseCustomColor(isCustom);
    if (isCustom) setCustomColor(themeColor);
    else setSwatchColor(themeColor);
  }, [themeColor]);

  const resolvedThemeColor = useCustomColor ? customColor : swatchColor;

  const handleCoverFile = async (file: File) => {
    setCoverError('');
    try {
      const dataUrl = await readCoverImageFile(file);
      onCoverImageChange(dataUrl);
    } catch (err) {
      if (err instanceof Error && err.message === 'COVER_TOO_LARGE') {
        setCoverError('封面圖需小於 512 KB');
      } else {
        setCoverError('無法讀取封面圖');
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-5">
        <div className="shrink-0 space-y-1">
          <Label>封面</Label>
          <div className="relative inline-flex max-w-sm">
            <button
              type="button"
              className="group relative block w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-transparent p-0"
              aria-label="上傳封面圖"
              onClick={() => fileRef.current?.click()}
            >
              <div
                className="aspect-[2/1] w-full min-w-[12rem]"
                style={{
                  backgroundColor: coverImage ? undefined : resolvedThemeColor,
                  backgroundImage: coverImage ? `url(${coverImage})` : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
              <span
                className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 group-hover:opacity-100 group-hover:bg-black/20"
                aria-hidden
              >
                <Camera size={22} className="text-white drop-shadow-sm" />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              tabIndex={-1}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleCoverFile(file);
              }}
            />
            {coverImage && (
              <MediaRemoveButton
                aria-label="移除封面圖"
                onClick={() => onCoverImageChange(undefined)}
              />
            )}
          </div>
        </div>

        <ColorSwatchPicker
          label="主題色"
          swatches={getAvatarSwatches()}
          value={swatchColor}
          onChange={(hex) => {
            setSwatchColor(hex);
            setUseCustomColor(false);
            onThemeColorChange(hex);
          }}
          customColor={{
            value: customColor,
            active: useCustomColor,
            ariaLabel: '自訂主題色',
            onChange: (hex) => {
              setCustomColor(hex);
              setUseCustomColor(true);
              onThemeColorChange(hex);
            },
          }}
          className="min-w-0 flex-1"
        />
      </div>
      {coverError && <p className="text-xs text-danger">{coverError}</p>}

      <p className="text-xs text-muted">封面圖建議小於 {MAX_COVER_BYTES / 1024} KB</p>
    </div>
  );
}
