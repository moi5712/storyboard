import { CHARACTER_DETAIL_FIELDS, formatBirthDeathValue, parseBirthDeathValue } from '../data/character-detail-framework';
import { CHARACTER_THEORY_FIELDS } from '../data/character-theory-framework';
import { Character, CharacterProfileField, CharacterType } from '../types';

const DETAIL_FIELD_DEFS = CHARACTER_DETAIL_FIELDS.map(({ id, label }) => ({ id, label }));
const THEORY_FIELD_DEFS = CHARACTER_THEORY_FIELDS.map(({ id, label }) => ({ id, label }));

const LEGACY_THEORY_KEYS = ['desire', 'fear', 'flaw'] as const;
const LEGACY_OC_KEYS = ['appearance', 'hobbies'] as const;

const THEORY_FIELD_IDS = new Set(CHARACTER_THEORY_FIELDS.map((f) => f.id));
const DETAIL_FIELD_IDS = new Set(CHARACTER_DETAIL_FIELDS.map((f) => f.id));

function templateForType(type: CharacterType) {
  return type === 'oc' ? DETAIL_FIELD_DEFS : THEORY_FIELD_DEFS;
}

function legacyValue(char: Character, key: string): string {
  return (char as unknown as Record<string, string | undefined>)[key] ?? '';
}

function buildTheoryFieldsFromValues(
  valueMap: Map<string, string>,
  extraFields: CharacterProfileField[] = []
): CharacterProfileField[] {
  const merged = CHARACTER_THEORY_FIELDS.map(({ id, label }) => ({
    id,
    label,
    value: valueMap.get(id) ?? '',
  }));

  const customFields = extraFields.filter((f) => !THEORY_FIELD_IDS.has(f.id));

  return [...merged, ...customFields];
}

function buildDetailFieldsFromValues(
  valueMap: Map<string, string>,
  extraFields: CharacterProfileField[] = []
): CharacterProfileField[] {
  const merged = CHARACTER_DETAIL_FIELDS.map(({ id, label }) => ({
    id,
    label,
    value: valueMap.get(id) ?? '',
  }));

  const customFields = extraFields.filter(
    (f) =>
      !DETAIL_FIELD_IDS.has(f.id) &&
      f.id !== 'appearance' &&
      f.id !== 'hobbies' &&
      f.id !== 'identity'
  );

  return [...merged, ...customFields];
}

/** 將任意欄位列表補齊為完整 theory 模板（切換分頁或載入舊資料時使用） */
export function normalizeTheoryFields(fields: CharacterProfileField[]): CharacterProfileField[] {
  const valueMap = new Map(fields.map((f) => [f.id, f.value]));
  migrateTheoryValueMap(valueMap);
  return buildTheoryFieldsFromValues(valueMap, fields);
}

/** 將任意欄位列表補齊為完整細節設定模板 */
export function normalizeDetailFields(fields: CharacterProfileField[]): CharacterProfileField[] {
  const valueMap = new Map(fields.map((f) => [f.id, f.value]));
  migrateDetailValueMap(valueMap);
  return buildDetailFieldsFromValues(valueMap, fields);
}

function splitPipeValue(raw: string, leftKey: string, rightKey: string): [string, string] {
  const parts = raw.split('｜').map((s) => s.trim());
  if (parts.length < 2) return [raw, ''];

  const left = parts[0].replace(new RegExp(`^${leftKey}[：:]\\s*`), '').trim();
  const right = parts[1].replace(new RegExp(`^${rightKey}[：:]\\s*`), '').trim();
  return [left, right];
}

function migrateTheoryValueMap(valueMap: Map<string, string>) {
  if (valueMap.has('positiveNegativeValues')) {
    const raw = valueMap.get('positiveNegativeValues')!;
    if (!valueMap.has('positiveValues') || !valueMap.get('positiveValues')?.trim()) {
      const [positive, negative] = splitPipeValue(raw, '正面', '負面');
      valueMap.set('positiveValues', positive);
      valueMap.set('negativeValues', negative);
    }
    valueMap.delete('positiveNegativeValues');
  }

  if (valueMap.has('fear') && !valueMap.get('surfaceFear')?.trim()) {
    const raw = valueMap.get('fear')!;
    if (raw.includes('｜')) {
      const [surface, deep] = splitPipeValue(raw, '表層', '深層');
      valueMap.set('surfaceFear', surface);
      valueMap.set('deepFear', deep);
    } else {
      valueMap.set('surfaceFear', raw);
    }
    valueMap.delete('fear');
  }

  if (valueMap.has('subconsciousMotivation')) {
    const raw = valueMap.get('subconsciousMotivation')!;
    if (raw.includes('｜') && !valueMap.get('motivationConflict')?.trim()) {
      const parts = raw.split('｜').map((s) => s.trim());
      valueMap.set(
        'subconsciousMotivation',
        parts[0].replace(/^例如[：:]\s*/, '').trim()
      );
      if (parts[1]) {
        valueMap.set(
          'motivationConflict',
          parts[1].replace(/^衝突[：:]\s*/, '').trim()
        );
      }
    }
  }

  if (valueMap.has('choicesUnderPressure')) {
    const raw = valueMap.get('choicesUnderPressure')!;
    if (!valueMap.get('positiveDilemma')?.trim()) {
      const [positive, negative] = splitPipeValue(raw, '正面', '負面');
      valueMap.set('positiveDilemma', positive);
      valueMap.set('negativeDilemma', negative);
    }
    valueMap.delete('choicesUnderPressure');
  }

  valueMap.delete('arcStart');
  valueMap.delete('arcEnd');
}

function migrateDetailValueMap(valueMap: Map<string, string>) {
  if (valueMap.has('appearance') && !valueMap.get('appearanceAnchor')?.trim()) {
    valueMap.set('appearanceAnchor', valueMap.get('appearance')!);
    valueMap.delete('appearance');
  }

  if (valueMap.has('hobbies') && !valueMap.get('interests')?.trim()) {
    valueMap.set('interests', valueMap.get('hobbies')!);
    valueMap.delete('hobbies');
  }

  if (valueMap.has('identity')) {
    const identity = valueMap.get('identity')!.trim();
    if (identity && !valueMap.get('occupation')?.trim()) {
      valueMap.set('occupation', identity);
    }
    valueMap.delete('identity');
  }

  if (valueMap.has('birthDeath')) {
    const raw = valueMap.get('birthDeath')!;
    if (raw.trim() && !raw.includes('\x1e')) {
      const { birth, death } = parseBirthDeathValue(raw);
      valueMap.set('birthDeath', formatBirthDeathValue(birth, death));
    }
  }
}

function mergeTheoryFields(char: Character): CharacterProfileField[] {
  const valueMap = new Map<string, string>();

  if (char.profileFields && char.profileFields.length > 0) {
    for (const field of char.profileFields) {
      valueMap.set(field.id, field.value);
    }
  } else {
    for (const key of LEGACY_THEORY_KEYS) {
      valueMap.set(key, legacyValue(char, key));
    }
  }

  migrateTheoryValueMap(valueMap);

  return buildTheoryFieldsFromValues(valueMap, char.profileFields ?? []);
}

function mergeDetailFields(char: Character): CharacterProfileField[] {
  const valueMap = new Map<string, string>();

  if (char.profileFields && char.profileFields.length > 0) {
    for (const field of char.profileFields) {
      valueMap.set(field.id, field.value);
    }
  }

  for (const key of LEGACY_OC_KEYS) {
    const val = legacyValue(char, key);
    if (val.trim()) {
      valueMap.set(key, val);
    }
  }

  migrateDetailValueMap(valueMap);

  return buildDetailFieldsFromValues(valueMap, char.profileFields ?? []);
}

export function createDefaultProfileFields(type: CharacterType): CharacterProfileField[] {
  return templateForType(type).map(({ id, label }) => ({ id, label, value: '' }));
}

export function resolveProfileFields(char: Character): CharacterProfileField[] {
  if (char.type === 'theory') {
    return mergeTheoryFields(char);
  }

  return mergeDetailFields(char);
}

export function profileFieldsForDisplay(char: Character): CharacterProfileField[] {
  return resolveProfileFields(char).filter((f) => f.value.trim());
}

function fieldValue(fields: CharacterProfileField[], id: string): string | undefined {
  return fields.find((f) => f.id === id)?.value;
}

/** 寫入 profileFields，並同步 legacy 欄位以相容舊資料 */
export function applyProfileFields(
  type: CharacterType,
  fields: CharacterProfileField[]
): Pick<
  Character,
  'profileFields' | 'desire' | 'fear' | 'flaw' | 'appearance' | 'hobbies'
> {
  const kept = fields.filter((f) => f.label.trim() || f.value.trim());

  if (type === 'oc') {
    const appearance =
      fieldValue(fields, 'appearanceAnchor') ?? fieldValue(fields, 'appearance');
    const hobbies = fieldValue(fields, 'interests') ?? fieldValue(fields, 'hobbies');

    return {
      profileFields: kept,
      appearance,
      hobbies,
    };
  }

  return {
    profileFields: kept,
    desire: fieldValue(fields, 'desire'),
    fear: [fieldValue(fields, 'surfaceFear'), fieldValue(fields, 'deepFear')]
      .filter((v) => v?.trim())
      .join('\n'),
    flaw: fieldValue(fields, 'flaw'),
  };
}

export function profileSectionTitle(type: CharacterType): string {
  return type === 'oc' ? '細節設定' : '編劇核心設定';
}

export { THEORY_FIELD_DEFS, DETAIL_FIELD_DEFS, LEGACY_THEORY_KEYS, LEGACY_OC_KEYS };
