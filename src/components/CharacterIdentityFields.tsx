import React from 'react';
import { CHARACTER_ROLE_OPTIONS } from '../data/characterRoles';
import { ColorSwatchPicker, Input, Select, Label } from './ui';
import type { ColorSwatch, CustomColorSwatchProps } from './ui';
import { CharacterAvatarField } from './CharacterAvatarField';

export interface CharacterIdentityFieldsProps {
  name: string;
  onNameChange: (name: string) => void;
  role: string;
  onRoleChange: (role: string) => void;
  customRoles?: string[];
  avatarColor: string;
  avatarImage?: string;
  onAvatarImageChange: (dataUrl: string | undefined) => void;
  swatches: readonly ColorSwatch[];
  colorValue: string;
  onColorChange: (hex: string) => void;
  customColor?: CustomColorSwatchProps;
}

/** 頭像 + 代表色（左）／名稱、定位（右） */
export function CharacterIdentityFields({
  name,
  onNameChange,
  role,
  onRoleChange,
  customRoles = [],
  avatarColor,
  avatarImage,
  onAvatarImageChange,
  swatches,
  colorValue,
  onColorChange,
  customColor,
}: CharacterIdentityFieldsProps) {
  const builtInRoleValues = new Set<string>(CHARACTER_ROLE_OPTIONS.map((opt) => opt.value));
  const mergedRoleOptions = [
    ...CHARACTER_ROLE_OPTIONS.map(({ value, label }) => ({ value, label })),
    ...customRoles
      .filter((roleName) => roleName.trim() !== '' && !builtInRoleValues.has(roleName))
      .map((roleName) => ({ value: roleName, label: roleName })),
  ];

  return (
    <div className="flex items-start gap-5">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <CharacterAvatarField
          name={name}
          avatarColor={avatarColor}
          avatarImage={avatarImage}
          onAvatarImageChange={onAvatarImageChange}
        />
        <ColorSwatchPicker
          swatches={swatches}
          value={colorValue}
          onChange={onColorChange}
          customColor={customColor}
          columns={3}
          className="space-y-0"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        <div className="space-y-1">
          <Label variant="emphasis" htmlFor="char-name">角色名稱</Label>
          <Input
            id="char-name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="角色名稱"
          />
        </div>
        <div className="space-y-1">
          <Label variant="emphasis" htmlFor="char-role">劇本定位</Label>
          <Select
            id="char-role"
            value={role}
            onChange={(e) => onRoleChange(e.target.value)}
            className="w-full"
          >
            {mergedRoleOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
