import React, { useEffect, useState } from 'react';
import { WorldTerm, WorldCategory, Character } from '../types';
import { WORLD_CATEGORY_LABELS, WORLD_CATEGORIES } from '../data/worldCategories';
import {
  EditModalShell,
  InlineTitleInput,
  Label,
  Input,
  Select,
  AutoResizeTextarea,
  TagPickerField,
} from './ui';
import { CharacterTagIcon, WorldTermTagIcon } from './ui/SolidSvgIcon';

export interface WorldTermEditModalProps {
  term: WorldTerm | null;
  isNew: boolean;
  characters: Character[];
  worldTerms: WorldTerm[];
  customCategories?: string[];
  onSave: (term: WorldTerm) => void;
  onDelete?: () => void;
  onClose: () => void;
}

export default function WorldTermEditModal({
  term,
  isNew,
  characters,
  worldTerms,
  customCategories = [],
  onSave,
  onDelete,
  onClose,
}: WorldTermEditModalProps) {
  const CUSTOM_CATEGORY_PREFIX = '__custom_folder__:';
  const [name, setName] = useState('');
  const [category, setCategory] = useState<WorldCategory>('term');
  const [folder, setFolder] = useState('');
  const [content, setContent] = useState('');
  const [linkedCharacterIds, setLinkedCharacterIds] = useState<string[]>([]);
  const [linkedTermIds, setLinkedTermIds] = useState<string[]>([]);

  useEffect(() => {
    if (isNew) {
      setName('');
      setCategory('term');
      setFolder('');
      setContent('');
      setLinkedCharacterIds([]);
      setLinkedTermIds([]);
      return;
    }
    if (!term) return;
    setName(term.name);
    setCategory(term.category);
    setFolder(term.folder || '');
    setContent(term.content);
    setLinkedCharacterIds(term.linkedCharacterIds || []);
    setLinkedTermIds(term.linkedTermIds || []);
  }, [term, isNew]);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      id: term?.id || `term-${Date.now()}`,
      name: name.trim(),
      category,
      folder: folder.trim() || '通用設定',
      content,
      linkedCharacterIds: linkedCharacterIds.length > 0 ? linkedCharacterIds : undefined,
      linkedTermIds: linkedTermIds.length > 0 ? linkedTermIds : undefined,
    });
    onClose();
  };

  const otherTerms = worldTerms.filter((t) => t.id !== term?.id);
  const isCustomCategorySelected = customCategories.includes(folder);
  const categorySelectValue = isCustomCategorySelected
    ? `${CUSTOM_CATEGORY_PREFIX}${folder}`
    : category;

  const asideContent = (characters.length > 0 || otherTerms.length > 0) ? (
    <div className="flex flex-col gap-4">
      {characters.length > 0 && (
        <TagPickerField
          label="關聯人物"
          icon={<CharacterTagIcon />}
          options={characters.map((c) => ({
            id: c.id,
            label: c.name,
          }))}
          selected={linkedCharacterIds}
          onChange={setLinkedCharacterIds}
          placeholder="搜尋角色…"
        />
      )}
      {otherTerms.length > 0 && (
        <TagPickerField
          label="關聯設定"
          icon={<WorldTermTagIcon />}
          options={otherTerms.map((t) => ({
            id: t.id,
            label: t.name,
          }))}
          selected={linkedTermIds}
          onChange={setLinkedTermIds}
          placeholder="搜尋設定詞…"
        />
      )}
    </div>
  ) : undefined;

  return (
    <EditModalShell
      ariaLabel={isNew ? '新增設定' : '編輯設定'}
      modalClassName={asideContent ? 'max-w-3xl' : 'max-w-xl'}
      onClose={onClose}
      onSave={handleSave}
      onDelete={!isNew && onDelete ? onDelete : undefined}
      aside={asideContent}
      title={
        <InlineTitleInput
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="設定名稱"
          className="w-full text-xl font-semibold"
        />
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="term-category">設定類別</Label>
            <Select
              id="term-category"
              value={categorySelectValue}
              onChange={(e) => {
                const nextValue = e.target.value;
                if (nextValue.startsWith(CUSTOM_CATEGORY_PREFIX)) {
                  const nextFolder = nextValue.slice(CUSTOM_CATEGORY_PREFIX.length);
                  setCategory('term');
                  setFolder(nextFolder);
                  return;
                }
                // switching back to built-in: clear folder if it was a custom category
                if (customCategories.includes(folder)) setFolder('');
                setCategory(nextValue as WorldCategory);
              }}
              className="w-full"
            >
              {WORLD_CATEGORIES.map(({ key, navLabel }) => (
                <option key={key} value={key}>
                  {navLabel}
                </option>
              ))}
              {customCategories.map((cat) => (
                <option key={cat} value={`${CUSTOM_CATEGORY_PREFIX}${cat}`}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
          {!isCustomCategorySelected && (
            <div className="space-y-1">
              <Label htmlFor="term-folder">歸屬資料夾</Label>
              <Input
                id="term-folder"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="通用設定"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col space-y-1">
          <Label htmlFor="term-content">詳細設定內容</Label>
          <AutoResizeTextarea
            id="term-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[280px] leading-relaxed"
          />
        </div>
      </div>
    </EditModalShell>
  );
}
