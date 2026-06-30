import React, { useMemo } from 'react';
import type { Character } from '../../types';
import {
  CHARACTER_ONE_OFF_PRESETS,
  CHARACTER_SUFFIX_PRESETS,
} from '../../data/bodyBlocks';
import { formatDialogueSpeaker } from '../../utils/bodyBlocks';
import { MenuItem } from '../ui/menu';
import { InlinePresetPicker, MenuSectionLabel } from '../ui/InlinePresetPicker';

export interface DialogueCharacterPickerProps {
  value?: string;
  name: string;
  suffix: string;
  linked: Character[];
  others: Character[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suffixOpen: boolean;
  onSuffixOpenChange: (open: boolean) => void;
  onChange: (id: string | undefined, name: string, suffix?: string) => void;
}

export function DialogueCharacterPicker({
  value,
  name,
  suffix,
  linked,
  others,
  open,
  onOpenChange,
  suffixOpen,
  onSuffixOpenChange,
  onChange,
}: DialogueCharacterPickerProps) {
  const linkedOptions = useMemo(
    () => linked.filter((char) => char.id !== value),
    [linked, value]
  );
  const otherOptions = useMemo(
    () => others.filter((char) => char.id !== value),
    [others, value]
  );
  const oneOffOptions = useMemo(
    () => CHARACTER_ONE_OFF_PRESETS.filter((label) => !(name === label && !value)),
    [name, value]
  );
  const suffixOptions = useMemo(
    () => CHARACTER_SUFFIX_PRESETS.filter((label) => label !== suffix.trim()),
    [suffix]
  );

  const hasMenuOptions =
    linkedOptions.length > 0 || otherOptions.length > 0 || oneOffOptions.length > 0;
  const hasSuffixMenuOptions = suffixOptions.length > 0 || Boolean(suffix.trim());

  const fullSpeakerName = formatDialogueSpeaker({
    type: 'dialogue',
    id: '',
    characterName: name,
    characterSuffix: suffix,
    line: '',
  });
  const display = name.trim() || '選擇角色';
  const suffixDisplay = suffix.trim() ? `(${suffix.trim()})` : '( )';

  const pickCharacter = (char: Character) => {
    onChange(char.id, char.name, suffix);
    onOpenChange(false);
  };

  const pickOneOff = (label: string) => {
    onChange(undefined, label, suffix);
    onOpenChange(false);
  };

  const pickSuffix = (label: string) => {
    onChange(value, name, label);
    onSuffixOpenChange(false);
  };

  const clearSuffix = () => {
    onChange(value, name, '');
    onSuffixOpenChange(false);
  };

  const characterScrollDeps = [
    name,
    linkedOptions.length,
    otherOptions.length,
    oneOffOptions.length,
  ];
  const suffixScrollDeps = [suffix, suffixOptions.length];

  return (
    <div data-body-menu-root className="flex flex-wrap items-center">
      <InlinePresetPicker
        display={display}
        isPlaceholder={!name.trim()}
        open={open}
        onOpenChange={onOpenChange}
        title={fullSpeakerName || undefined}
        minMenuWidth={176}
        scrollDeps={characterScrollDeps}
        className="px-0"
        onTriggerClick={() => {
          if (!hasMenuOptions) return;
          onSuffixOpenChange(false);
          onOpenChange(!open);
        }}
      >
        {linkedOptions.length > 0 && (
          <>
            <MenuSectionLabel>已關聯</MenuSectionLabel>
            {linkedOptions.map((char) => (
              <MenuItem key={char.id} className="truncate" onClick={() => pickCharacter(char)}>
                {char.name}
              </MenuItem>
            ))}
          </>
        )}
        {otherOptions.length > 0 && (
          <>
            {linkedOptions.length > 0 && <div className="my-1 border-t border-border" />}
            <MenuSectionLabel>全部角色</MenuSectionLabel>
            {otherOptions.map((char) => (
              <MenuItem key={char.id} className="truncate" onClick={() => pickCharacter(char)}>
                {char.name}
              </MenuItem>
            ))}
          </>
        )}
        {oneOffOptions.length > 0 && (
          <>
            {(linkedOptions.length > 0 || otherOptions.length > 0) && (
              <div className="my-1 border-t border-border" />
            )}
            <MenuSectionLabel>其他</MenuSectionLabel>
            {oneOffOptions.map((label) => (
              <MenuItem key={label} onClick={() => pickOneOff(label)}>
                {label}
              </MenuItem>
            ))}
          </>
        )}
      </InlinePresetPicker>

      <InlinePresetPicker
        display={suffixDisplay}
        isPlaceholder={!suffix.trim()}
        open={suffixOpen}
        onOpenChange={onSuffixOpenChange}
        minMenuWidth={144}
        scrollDeps={suffixScrollDeps}
        className="px-0"
        onTriggerClick={() => {
          if (!hasSuffixMenuOptions) return;
          onOpenChange(false);
          onSuffixOpenChange(!suffixOpen);
        }}
      >
        {suffixOptions.map((label) => (
          <MenuItem key={label} onClick={() => pickSuffix(label)}>
            {label}
          </MenuItem>
        ))}
        {suffix.trim() && (
          <>
            {suffixOptions.length > 0 && <div className="my-1 border-t border-border" />}
            <MenuItem className="text-muted" onClick={clearSuffix}>
              清除標註
            </MenuItem>
          </>
        )}
      </InlinePresetPicker>
    </div>
  );
}
