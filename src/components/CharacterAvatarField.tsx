import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { cn } from '../lib/cn';
import { contrastIconClass } from '../utils/cardColors';
import { CharacterAvatar } from './CharacterAvatar';
import { MediaRemoveButton } from './MediaRemoveButton';
import { readCoverImageFile } from '../lib/projectCover';

export interface CharacterAvatarFieldProps {
  name: string;
  avatarColor: string;
  avatarImage?: string;
  onAvatarImageChange: (dataUrl: string | undefined) => void;
}

export function CharacterAvatarField({
  name,
  avatarColor,
  avatarImage,
  onAvatarImageChange,
}: CharacterAvatarFieldProps) {
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError('');
    try {
      const dataUrl = await readCoverImageFile(file);
      onAvatarImageChange(dataUrl);
    } catch (err) {
      if (err instanceof Error && err.message === 'COVER_TOO_LARGE') {
        setError('頭像需小於 512 KB');
      } else {
        setError('無法讀取頭像');
      }
    }
  };

  const iconClass = avatarImage ? 'text-white drop-shadow-sm' : contrastIconClass(avatarColor);

  return (
    <div className="space-y-1">
      <div className="relative inline-flex">
        <button
          type="button"
          className="group relative block cursor-pointer rounded-full border-0 bg-transparent p-0"
          aria-label="上傳頭像"
          onClick={() => fileRef.current?.click()}
        >
          <CharacterAvatar
            name={name || '角'}
            avatarColor={avatarColor}
            avatarImage={avatarImage}
            size="lg"
          />
          <span
            className={cn(
              'pointer-events-none absolute inset-0 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100',
              avatarImage && 'bg-black/20'
            )}
            aria-hidden
          >
            <Camera size={20} className={iconClass} />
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
            if (file) void handleFile(file);
          }}
        />
        {avatarImage && (
          <MediaRemoveButton
            aria-label="移除頭像"
            onClick={(e) => {
              e.preventDefault();
              onAvatarImageChange(undefined);
            }}
          />
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
