import React, { useMemo, useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { CharacterProfileField } from '../types';
import {
  CHARACTER_DETAIL_GROUPS,
  CHARACTER_DETAIL_FIELDS,
  formatBirthDeathValue,
  getDetailFieldDef,
  parseBirthDeathValue,
} from '../data/character-detail-framework';
import {
  CHARACTER_THEORY_GROUPS,
  CHARACTER_THEORY_FIELDS,
  getTheoryFieldDef,
} from '../data/character-theory-framework';
import { AutoResizeTextarea, Input, Button, IconButton, Label, Select } from './ui';

const GENDER_PRESETS = ['男性', '女性'] as const;

function GenderSelectField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const isPreset = GENDER_PRESETS.includes(value as (typeof GENDER_PRESETS)[number]);
  const [otherMode, setOtherMode] = useState(!isPreset && value !== '');
  const [otherText, setOtherText] = useState(!isPreset ? value : '');

  useEffect(() => {
    const preset = GENDER_PRESETS.includes(value as (typeof GENDER_PRESETS)[number]);
    if (preset) {
      setOtherMode(false);
    } else if (value !== '' && value !== otherText) {
      setOtherText(value);
      setOtherMode(true);
    }
  }, [value]);

  const handlePreset = (preset: string) => {
    setOtherMode(false);
    onChange(value === preset ? '' : preset);
  };

  const handleOther = () => {
    setOtherMode(true);
    onChange(otherText);
  };

  const handleOtherText = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOtherText(e.target.value);
    onChange(e.target.value);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {GENDER_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => handlePreset(preset)}
            className={`rounded-full border px-3 py-1 text-sm transition-none ${
              value === preset
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-border text-foreground-secondary hover:border-accent/50'
            }`}
          >
            {preset}
          </button>
        ))}
        <button
          type="button"
          onClick={handleOther}
          className={`rounded-full border px-3 py-1 text-sm transition-none ${
            otherMode
              ? 'border-accent bg-accent/10 text-accent'
              : 'border-border text-foreground-secondary hover:border-accent/50'
          }`}
        >
          其他
        </button>
      </div>
      {otherMode && (
        <Input
          value={otherText}
          onChange={handleOtherText}
          placeholder="自行輸入…"
          aria-label="自訂性別"
          autoFocus
        />
      )}
    </div>
  );
}

type TemplateFieldDef = {
  id: string;
  groupId: string;
  label: string;
  description: string;
  placeholder: string;
  inputType?: 'textarea' | 'select' | 'birthDeath' | 'genderSelect';
  options?: { value: string; label: string }[];
};

type TemplateGroupDef = {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
};

interface CharacterProfileFieldsEditorProps {
  title?: string;
  fields: CharacterProfileField[];
  onChange: (fields: CharacterProfileField[]) => void;
  variant?: 'freeform' | 'theory' | 'detail';
}

function getTemplateConfig(variant: 'theory' | 'detail'): {
  groups: TemplateGroupDef[];
  fields: TemplateFieldDef[];
  getDef: (id: string) => TemplateFieldDef | undefined;
} {
  if (variant === 'theory') {
    return {
      groups: CHARACTER_THEORY_GROUPS,
      fields: CHARACTER_THEORY_FIELDS,
      getDef: getTheoryFieldDef,
    };
  }

  return {
    groups: CHARACTER_DETAIL_GROUPS,
    fields: CHARACTER_DETAIL_FIELDS,
    getDef: getDetailFieldDef,
  };
}

export default function CharacterProfileFieldsEditor({
  title,
  fields,
  onChange,
  variant = 'freeform',
}: CharacterProfileFieldsEditorProps) {
  const isTemplate = variant === 'theory' || variant === 'detail';
  const templateConfig = isTemplate ? getTemplateConfig(variant) : null;

  const fieldMap = useMemo(() => new Map(fields.map((f) => [f.id, f])), [fields]);

  const updateField = (id: string, patch: Partial<CharacterProfileField>) => {
    if (fields.some((f) => f.id === id)) {
      onChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
      return;
    }

    const def = templateConfig?.getDef(id);
    onChange([
      ...fields,
      { id, label: def?.label ?? id, value: patch.value ?? '' },
    ]);
  };

  const removeField = (id: string) => {
    onChange(fields.filter((f) => f.id !== id));
  };

  const addField = () => {
    onChange([
      ...fields,
      { id: `field-${Date.now()}`, label: '新欄位', value: '' },
    ]);
  };

  const renderTemplateField = (fieldId: string) => {
    if (!templateConfig) return null;

    const def = templateConfig.getDef(fieldId);
    if (!def) return null;

    const field = fieldMap.get(fieldId) ?? { id: fieldId, label: def.label, value: '' };
    const isBirthDeath = def.inputType === 'birthDeath';
    const isSelect = def.inputType === 'select' && def.options && def.options.length > 0;
    const isGenderSelect = def.inputType === 'genderSelect';
    const selectOptions = isSelect ? def.options! : [];
    const hasCustomValue =
      isSelect && field.value && !selectOptions.some((opt) => opt.value === field.value);
    const birthDeath = isBirthDeath ? parseBirthDeathValue(field.value) : null;

    const updateBirthDeath = (part: 'birth' | 'death', next: string) => {
      const current = parseBirthDeathValue(field.value);
      const merged =
        part === 'birth'
          ? { birth: next, death: current.death }
          : { birth: current.birth, death: next };
      updateField(field.id, { value: formatBirthDeathValue(merged.birth, merged.death) });
    };

    return (
      <div key={field.id} className="ui-theory-field">
        <p className="ui-label-emphasis">{def.label}</p>
        {def.description && (
          <p className="text-xs text-muted leading-relaxed">{def.description}</p>
        )}
        {isGenderSelect ? (
          <GenderSelectField
            value={field.value}
            onChange={(v) => updateField(field.id, { value: v })}
          />
        ) : isBirthDeath && birthDeath ? (
          <div className="flex items-center gap-2">
            <Input
              id={`${field.id}-birth`}
              value={birthDeath.birth}
              onChange={(e) => updateBirthDeath('birth', e.target.value)}
              placeholder="1998"
              aria-label="出生"
              className="min-w-0 flex-1"
            />
            <span className="shrink-0 text-muted" aria-hidden>
              —
            </span>
            <Input
              id={`${field.id}-death`}
              value={birthDeath.death}
              onChange={(e) => updateBirthDeath('death', e.target.value)}
              placeholder="不詳"
              aria-label="卒年"
              className="min-w-0 flex-1"
            />
          </div>
        ) : isSelect ? (
          <Select
            value={field.value}
            onChange={(e) => updateField(field.id, { value: e.target.value })}
            className="w-full"
            aria-label={def.label}
          >
            <option value="">{def.placeholder || '請選擇'}</option>
            {hasCustomValue && (
              <option value={field.value}>{field.value}</option>
            )}
            {selectOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        ) : (
          <AutoResizeTextarea
            value={field.value}
            onChange={(e) => updateField(field.id, { value: e.target.value })}
            placeholder={def.placeholder}
            aria-label={def.label}
          />
        )}
      </div>
    );
  };

  if (isTemplate && templateConfig) {
    return (
      <div>
        {title ? (
          <Label variant="section" className="mb-3">
            {title}
          </Label>
        ) : null}

        <div className="divide-y divide-border">
          {templateConfig.groups.map((group) => {
            const groupFields = templateConfig.fields.filter((f) => f.groupId === group.id);
            return (
              <section key={group.id} className="py-4 first:pt-0 last:pb-0">
                <header className="space-y-1">
                  <h3 className="ui-theory-group-title">{group.title}</h3>
                  {group.subtitle && (
                    <p className="ui-theory-group-subtitle">{group.subtitle}</p>
                  )}
                  {group.description && (
                    <p className="ui-theory-group-desc">{group.description}</p>
                  )}
                </header>
                <div className="mt-3 space-y-0">
                  {groupFields.map((def) => renderTemplateField(def.id))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Label variant="section" className="mb-0">
          {title}
        </Label>
        <Button variant="secondary" size="sm" onClick={addField}>
          新增欄位
        </Button>
      </div>

      {fields.length === 0 ? (
        <div className="py-6 border border-dashed border-border rounded-lg text-center text-xs text-muted">
          尚無欄位，點擊「新增欄位」
        </div>
      ) : (
        <div>
          {fields.map((field) => (
            <div key={field.id} className="ui-field-block">
              <div className="ui-field-block-header">
                <Input
                  value={field.label}
                  onChange={(e) => updateField(field.id, { label: e.target.value })}
                  className="ui-input-ghost flex-1 min-w-0"
                  placeholder="欄位名稱"
                  aria-label="欄位名稱"
                />
                <IconButton
                  aria-label="刪除欄位"
                  onClick={() => removeField(field.id)}
                  className="shrink-0 hover:bg-transparent hover:text-muted"
                >
                  <X size={12} />
                </IconButton>
              </div>
              <AutoResizeTextarea
                value={field.value}
                onChange={(e) => updateField(field.id, { value: e.target.value })}
                placeholder="內容…"
                aria-label={`${field.label} 內容`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
