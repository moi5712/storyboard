import React, { useState, useEffect, useMemo } from 'react';
import {
  Character,
  CharacterType,
  CharacterRelation,
  CharacterProfileField,
} from '../types';
import type { CharacterRole } from '../data/characterRoles';
import { DEFAULT_AVATAR, getAvatarSwatches } from '../design/colors';
import { migrateAvatarColor, isPresetAvatarColor } from '../utils/cardColors';
import { X } from 'lucide-react';
import {
  AutoResizeTextarea,
  Textarea,
  Input,
  Label,
  Button,
  IconButton,
  ChipInput,
  EditModalShell,
  EditModalTabBar,
  AnchorDropdown,
  MenuItem,
} from './ui';
import CharacterProfileFieldsEditor from './CharacterProfileFieldsEditor';
import { CharacterIdentityFields } from './CharacterIdentityFields';
import {
  applyProfileFields,
  createDefaultProfileFields,
  normalizeDetailFields,
  normalizeTheoryFields,
  resolveProfileFields,
} from '../utils/characterProfileFields';

type EditorTab = 'basic' | 'theory' | 'oc' | 'relations';

const EDITOR_TABS: { value: EditorTab; label: string }[] = [
  { value: 'basic', label: '基本' },
  { value: 'theory', label: '內驅' },
  { value: 'oc', label: '細節' },
  { value: 'relations', label: '關係' },
];

export interface CharacterEditModalProps {
  character: Character | null;
  isNew: boolean;
  characters: Character[];
  customRoles?: string[];
  onSave: (character: Character, previousRelations?: CharacterRelation[]) => void;
  onDelete?: () => void;
  onClose: () => void;
}

export default function CharacterEditModal({
  character,
  isNew,
  characters,
  customRoles = [],
  onSave,
  onDelete,
  onClose,
}: CharacterEditModalProps) {
  const [editorTab, setEditorTab] = useState<EditorTab>('basic');
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState<string[]>([]);
  const [avatarColor, setAvatarColor] = useState(DEFAULT_AVATAR);
  const [avatarImage, setAvatarImage] = useState<string | undefined>();
  const [customColor, setCustomColor] = useState(DEFAULT_AVATAR);
  const [useCustomColor, setUseCustomColor] = useState(false);
  const [type, setType] = useState<CharacterType>('theory');
  const [role, setRole] = useState<CharacterRole>('supporting');
  const [tags, setTags] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [dialogueStyle, setDialogueStyle] = useState('');
  const [relations, setRelations] = useState<CharacterRelation[]>([]);
  const [profileFields, setProfileFields] = useState<CharacterProfileField[]>(() =>
    createDefaultProfileFields('theory')
  );
  const [themeColor, setThemeColor] = useState(DEFAULT_AVATAR);
  const [relationPickerOpen, setRelationPickerOpen] = useState(false);

  useEffect(() => {
    if (isNew) {
      setName('');
      setAliases([]);
      setAvatarColor(DEFAULT_AVATAR);
      setAvatarImage(undefined);
      setCustomColor(DEFAULT_AVATAR);
      setUseCustomColor(false);
      setType('theory');
      setRole('supporting');
      setTags([]);
      setDescription('');
      setDialogueStyle('');
      setRelations([]);
      setProfileFields(createDefaultProfileFields('theory'));
      setThemeColor(DEFAULT_AVATAR);
      setEditorTab('basic');
      return;
    }
    if (!character) return;
    const migrated = migrateAvatarColor(character.avatarColor);
    const isCustom = !isPresetAvatarColor(migrated);
    setName(character.name);
    setAliases(character.aliases || []);
    setAvatarColor(isCustom ? DEFAULT_AVATAR : migrated);
    setAvatarImage(character.avatarImage);
    setCustomColor(isCustom ? migrated : DEFAULT_AVATAR);
    setUseCustomColor(isCustom);
    setType(character.type);
    setRole((character.role || 'supporting') as CharacterRole);
    setTags(character.tags);
    setDescription(character.description);
    setDialogueStyle(character.dialogueStyle || '');
    setRelations(character.relations || []);
    setProfileFields(resolveProfileFields(character));
    setThemeColor(migrateAvatarColor(character.themeColor || character.avatarColor));
    setEditorTab('basic');
  }, [character, isNew]);

  const editingCharId = character?.id ?? null;

  const unusedRelationTargets = useMemo(
    () =>
      characters.filter(
        (c) => c.id !== editingCharId && !relations.some((r) => r.targetId === c.id)
      ),
    [characters, editingCharId, relations]
  );

  const theoryProfileFields = useMemo(
    () => normalizeTheoryFields(profileFields),
    [profileFields]
  );

  const detailProfileFields = useMemo(
    () => normalizeDetailFields(profileFields),
    [profileFields]
  );

  const handleEditorTabChange = (tab: EditorTab) => {
    setEditorTab(tab);
    setRelationPickerOpen(false);
    if (tab === 'theory') {
      if (type !== 'theory') setType('theory');
      setProfileFields((prev) => normalizeTheoryFields(prev));
    } else if (tab === 'oc') {
      if (type !== 'oc') setType('oc');
      setProfileFields((prev) => normalizeDetailFields(prev));
    }
  };

  const resolvedAvatarColor = useCustomColor ? customColor : avatarColor;

  const handleSave = () => {
    if (!name.trim()) return;

    const charId = editingCharId || `char-${Date.now()}`;
    const seenTargets = new Set<string>();
    const validRelations = relations.filter((r) => {
      if (!r.targetId || (!r.relation && !r.reverseRelation && !r.description)) return false;
      if (seenTargets.has(r.targetId)) return false;
      seenTargets.add(r.targetId);
      return true;
    });

    const previousRelations = character?.relations;

    const characterData: Character = {
      id: charId,
      name: name.trim(),
      aliases: aliases.length > 0 ? aliases : undefined,
      avatarColor: migrateAvatarColor(resolvedAvatarColor),
      avatarImage,
      type,
      role,
      tags,
      description,
      dialogueStyle: dialogueStyle.trim() || undefined,
      relations: validRelations,
      ...applyProfileFields(
        type,
        type === 'theory'
          ? normalizeTheoryFields(profileFields)
          : normalizeDetailFields(profileFields)
      ),
      ...(type === 'oc'
        ? { themeColor: migrateAvatarColor(themeColor || resolvedAvatarColor) }
        : {}),
    };

    onSave(characterData, previousRelations);
    onClose();
  };

  return (
    <EditModalShell
      ariaLabel={isNew ? '新增角色' : '編輯角色'}
      modalClassName="max-w-xl"
      onClose={onClose}
      onSave={handleSave}
      onDelete={!isNew && onDelete ? onDelete : undefined}
      tabs={
        <EditModalTabBar items={EDITOR_TABS} value={editorTab} onChange={handleEditorTabChange} />
      }
    >
      {editorTab === 'basic' && (
        <div className="flex flex-col gap-4">
          <div className="space-y-4">
            <CharacterIdentityFields
              name={name}
              onNameChange={setName}
              role={role}
              onRoleChange={(r) => setRole(r as CharacterRole)}
              customRoles={customRoles}
              avatarColor={resolvedAvatarColor}
              avatarImage={avatarImage}
              onAvatarImageChange={setAvatarImage}
              swatches={getAvatarSwatches()}
              colorValue={avatarColor}
              onColorChange={(hex) => {
                setAvatarColor(hex);
                setUseCustomColor(false);
                setThemeColor(hex);
              }}
              customColor={{
                value: customColor,
                active: useCustomColor,
                ariaLabel: '自訂代表色',
                onChange: (hex) => {
                  setCustomColor(hex);
                  setUseCustomColor(true);
                  setThemeColor(hex);
                },
              }}
            />

            <ChipInput label="別名" values={aliases} onChange={setAliases} placeholder="輸入後 Enter 新增" />
            <ChipInput label="屬性標籤" values={tags} onChange={setTags} placeholder="輸入後 Enter 新增" />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between">
              <Label variant="emphasis" htmlFor="char-desc">背景生平 / 人物簡介</Label>
              <span className={`text-xs tabular-nums ${description.length >= 150 ? 'text-destructive' : 'text-muted'}`}>
                {description.length}/150
              </span>
            </div>
            <Textarea
              id="char-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[10rem] leading-relaxed"
              maxLength={150}
            />
          </div>

          <div className="flex flex-col gap-1">
            <Label variant="emphasis" htmlFor="char-dialogue-style">對白風格</Label>
            <AutoResizeTextarea
              id="char-dialogue-style"
              value={dialogueStyle}
              onChange={(e) => setDialogueStyle(e.target.value)}
              placeholder="描述角色說話方式、口頭禪、語氣特徵…"
            />
          </div>
        </div>
      )}

      {editorTab === 'theory' && (
        <CharacterProfileFieldsEditor
          fields={theoryProfileFields}
          onChange={setProfileFields}
          variant="theory"
        />
      )}

      {editorTab === 'oc' && (
        <CharacterProfileFieldsEditor
          fields={detailProfileFields}
          onChange={setProfileFields}
          variant="detail"
        />
      )}

      {editorTab === 'relations' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2">
            <AnchorDropdown
              open={relationPickerOpen}
              onOpenChange={setRelationPickerOpen}
              align="end"
              panelClassName="max-w-[14rem]"
              trigger={
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setRelationPickerOpen((open) => !open)}
                  disabled={unusedRelationTargets.length === 0}
                >
                  新增
                </Button>
              }
            >
              {unusedRelationTargets.map((c) => (
                <MenuItem
                  key={c.id}
                  className="truncate"
                  onClick={() => {
                    setRelations([
                      ...relations,
                      {
                        id: `crel-${Date.now()}`,
                        targetId: c.id,
                        relation: '',
                        reverseRelation: '',
                        description: '',
                      },
                    ]);
                    setRelationPickerOpen(false);
                  }}
                >
                  {c.name}
                </MenuItem>
              ))}
            </AnchorDropdown>
          </div>

          {relations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted">
              尚無關係
            </div>
          ) : (
            relations.map((rel) => {
              const targetName = characters.find((c) => c.id === rel.targetId)?.name ?? '對象';
              const currentName = name.trim() || '此角色';

              return (
              <div key={rel.id} className="ui-field-block">
                <div className="ui-field-block-header justify-between">
                  <span className="ui-field-title flex-1 truncate">
                    {targetName}
                  </span>
                  <IconButton
                    aria-label="刪除關係"
                    onClick={() => setRelations(relations.filter((r) => r.id !== rel.id))}
                    className="shrink-0 hover:bg-transparent hover:text-muted"
                  >
                    <X size={12} />
                  </IconButton>
                </div>
                <div className="space-y-1">
                  <Label>{currentName} → {targetName}</Label>
                  <Input
                    value={rel.relation}
                    onChange={(e) =>
                      setRelations(
                        relations.map((r) =>
                          r.id === rel.id ? { ...r, relation: e.target.value } : r
                        )
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>{targetName} → {currentName}</Label>
                  <Input
                    value={rel.reverseRelation}
                    onChange={(e) =>
                      setRelations(
                        relations.map((r) =>
                          r.id === rel.id ? { ...r, reverseRelation: e.target.value } : r
                        )
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>詳細說明</Label>
                  <AutoResizeTextarea
                    value={rel.description || ''}
                    onChange={(e) =>
                      setRelations(
                        relations.map((r) =>
                          r.id === rel.id ? { ...r, description: e.target.value } : r
                        )
                      )
                    }
                  />
                </div>
              </div>
            );
            })
          )}
        </div>
      )}
    </EditModalShell>
  );
}
