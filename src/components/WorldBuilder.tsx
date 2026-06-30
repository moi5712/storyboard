import React, { useState, useMemo, useRef, useEffect } from 'react';
import { WorldTerm, WorldCategory, Character } from '../types';
import { WORLD_CATEGORY_LABELS, WORLD_CATEGORY_NAV, WORLD_CATEGORIES } from '../data/worldCategories';
import { Library, Plus, X } from 'lucide-react';
import {
  Card as UiCard,
  EmptyState,
  Input,
  Button,
  ConfirmModal,
  Sidebar,
  NavListItem,
} from './ui';
import WorldTermEditModal from './WorldTermEditModal';

type CategoryFilter = WorldCategory | 'all' | `custom:${string}`;

interface WorldBuilderProps {
  worldTerms: WorldTerm[];
  characters: Character[];
  onUpdateWorldTerms: (updatedTerms: WorldTerm[]) => void;
  customCategories: string[];
  onUpdateCustomCategories: (cats: string[]) => void;
}

export default function WorldBuilder({
  worldTerms,
  characters,
  onUpdateWorldTerms,
  customCategories,
  onUpdateCustomCategories,
}: WorldBuilderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [editingTerm, setEditingTerm] = useState<WorldTerm | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [editCategoryValue, setEditCategoryValue] = useState('');
  const newCategoryInputRef = useRef<HTMLInputElement>(null);
  const editCategoryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (addingCategory) newCategoryInputRef.current?.focus();
  }, [addingCategory]);

  useEffect(() => {
    if (editingCategoryName !== null) editCategoryInputRef.current?.focus();
  }, [editingCategoryName]);

  const commitNewCategory = () => {
    const name = newCategoryName.trim();
    if (name && !customCategories.includes(name)) {
      onUpdateCustomCategories([...customCategories, name]);
    }
    setNewCategoryName('');
    setAddingCategory(false);
  };

  const commitEditCategory = () => {
    if (editingCategoryName === null) return;
    const next = editCategoryValue.trim();
    if (next && next !== editingCategoryName && !customCategories.includes(next)) {
      onUpdateCustomCategories(customCategories.map((c) => c === editingCategoryName ? next : c));
      if (selectedCategory === `custom:${editingCategoryName}`) setSelectedCategory(`custom:${next}`);
    }
    setEditingCategoryName(null);
  };

  const removeCustomCategory = (cat: string) => {
    onUpdateCustomCategories(customCategories.filter((c) => c !== cat));
    if (selectedCategory === `custom:${cat}`) setSelectedCategory('all');
  };

  const categoryCount = (key: CategoryFilter) => {
    if (key === 'all') return worldTerms.length;
    if (key.startsWith('custom:')) {
      const folder = key.slice(7);
      return worldTerms.filter((w) => w.folder === folder).length;
    }
    return worldTerms.filter((w) => w.category === key).length;
  };

  const filteredTerms = useMemo(() => {
    return worldTerms.filter((term) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        term.name.toLowerCase().includes(q) ||
        term.content.toLowerCase().includes(q);
      let matchesCat = true;
      if (selectedCategory === 'all') {
        matchesCat = true;
      } else if (selectedCategory.startsWith('custom:')) {
        const folder = selectedCategory.slice(7);
        matchesCat = term.folder === folder;
      } else {
        matchesCat = term.category === selectedCategory;
      }
      return matchesSearch && matchesCat;
    });
  }, [worldTerms, searchQuery, selectedCategory]);

  const handleOpenCreate = () => {
    setEditingTerm(null);
    setIsCreating(true);
  };

  const handleSave = (termData: WorldTerm) => {
    if (worldTerms.some((t) => t.id === termData.id)) {
      onUpdateWorldTerms(worldTerms.map((t) => (t.id === termData.id ? termData : t)));
    } else {
      onUpdateWorldTerms([...worldTerms, termData]);
    }
  };

  const handleDelete = () => {
    if (!editingTerm) return;
    onUpdateWorldTerms(worldTerms.filter((t) => t.id !== editingTerm.id));
    setEditingTerm(null);
    setIsCreating(false);
    setDeleteConfirm(false);
  };

  const modalOpen = isCreating || editingTerm !== null;

  const sidebarTools = (
    <div className="space-y-2 shrink-0">
      <Input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="搜尋設定詞…"
      />
      <Button size="sm" className="w-full" onClick={handleOpenCreate}>
        + 新增設定
      </Button>
    </div>
  );

  return (
    <div className="relative flex h-full overflow-hidden bg-app text-foreground">
      <Sidebar
        aria-label="設定分類"
        className="hidden w-72 shrink-0 flex-col gap-3 border-r bg-surface-muted/40 p-3 md:flex"
      >
        {sidebarTools}
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          {WORLD_CATEGORY_NAV.map(({ key, label }) => (
            <NavListItem
              key={key}
              active={selectedCategory === key}
              trailing={categoryCount(key)}
              onClick={() => setSelectedCategory(key)}
            >
              {label}
            </NavListItem>
          ))}

          {customCategories.map((cat) => (
            <div key={cat} className="group/item">
              {editingCategoryName === cat ? (
                <input
                  ref={editCategoryInputRef}
                  value={editCategoryValue}
                  onChange={(e) => setEditCategoryValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEditCategory();
                    if (e.key === 'Escape') setEditingCategoryName(null);
                  }}
                  onBlur={commitEditCategory}
                  className="w-full rounded-lg px-2.5 py-1.5 text-xs text-foreground bg-surface-hover/50 outline-none"
                />
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  aria-current={selectedCategory === `custom:${cat}` ? 'true' : undefined}
                  className={`ui-nav-list-item${selectedCategory === `custom:${cat}` ? ' ui-nav-list-item-active' : ''}`}
                  onClick={() => {
                    if (selectedCategory === `custom:${cat}`) { setEditingCategoryName(cat); setEditCategoryValue(cat); }
                    else setSelectedCategory(`custom:${cat}`);
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.currentTarget.click(); }}
                >
                  <span className="min-w-0 truncate">{cat}</span>
                  <span className="relative shrink-0 flex items-center justify-end text-xs text-muted" style={{ minWidth: '1.5rem' }}>
                    <span className="group-hover/item:invisible">{categoryCount(`custom:${cat}`)}</span>
                    <button
                      type="button"
                      aria-label={`刪除分類 ${cat}`}
                      className="absolute inset-0 flex items-center justify-end invisible group-hover/item:visible text-muted hover:text-foreground"
                      onClick={(e) => { e.stopPropagation(); removeCustomCategory(cat); }}
                    >
                      <X size={11} />
                    </button>
                  </span>
                </div>
              )}
            </div>
          ))}

          {addingCategory ? (
            <input
              ref={newCategoryInputRef}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitNewCategory();
                if (e.key === 'Escape') { setAddingCategory(false); setNewCategoryName(''); }
              }}
              onBlur={commitNewCategory}
              placeholder="分類名稱…"
              className="w-full rounded-lg px-2.5 py-1.5 text-xs text-foreground bg-surface-hover/50 outline-none placeholder:text-muted"
            />
          ) : (
            <button
              type="button"
              className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted hover:bg-surface-hover/50"
              onClick={() => setAddingCategory(true)}
            >
              <Plus size={11} />
              新增分類
            </button>
          )}
        </div>
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 space-y-2 border-b border-border p-3 md:hidden">
          {sidebarTools}
          <div className="flex gap-1 overflow-x-auto">
            {WORLD_CATEGORY_NAV.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(key)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
                  selectedCategory === key
                    ? 'bg-surface-muted font-medium text-foreground'
                    : 'text-muted'
                }`}
              >
                {label} ({categoryCount(key)})
              </button>
            ))}
          </div>
        </div>

        <section aria-label="設定詞列表" className="flex-1 overflow-y-auto p-4">
          {filteredTerms.length === 0 ? (
            <EmptyState
              icon={<Library size={28} className="text-muted" />}
              title={
                searchQuery || selectedCategory !== 'all'
                  ? '找不到符合的設定詞'
                  : '尚無世界觀設定'
              }
              hint="使用側欄「新增設定」建立"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredTerms.map((term) => (
                <UiCard
                  key={term.id}
                  variant="interactive"
                  padding="md"
                  onClick={() => {
                    setEditingTerm(term);
                    setIsCreating(false);
                  }}
                  className="min-w-0 cursor-pointer text-left"
                >
                  <div className="space-y-2">
                    <h3 className="truncate text-sm font-semibold text-foreground">{term.name}</h3>
                    <p className="truncate text-xs text-muted">
                      {(() => {
                        const isCustomFolder = customCategories.includes(term.folder ?? '');
                        if (isCustomFolder) return term.folder;
                        const catLabel = WORLD_CATEGORIES.find((c) => c.key === term.category)?.navLabel ?? WORLD_CATEGORY_LABELS[term.category];
                        return term.folder && term.folder !== '通用設定' ? `${catLabel} · ${term.folder}` : catLabel;
                      })()}
                    </p>
                    {term.content && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-foreground-secondary whitespace-pre-line">
                        {term.content}
                      </p>
                    )}
                  </div>
                </UiCard>
              ))}
            </div>
          )}
        </section>
      </div>

      {modalOpen && (
        <WorldTermEditModal
          term={editingTerm}
          isNew={isCreating}
          characters={characters}
          worldTerms={worldTerms}
          customCategories={customCategories}
          onSave={handleSave}
          onDelete={editingTerm ? () => setDeleteConfirm(true) : undefined}
          onClose={() => {
            setEditingTerm(null);
            setIsCreating(false);
          }}
        />
      )}

      <ConfirmModal
        open={deleteConfirm}
        title="確定刪除此設定？"
        confirmLabel="刪除"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
