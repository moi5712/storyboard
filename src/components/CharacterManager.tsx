import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Character, CharacterRole, Card } from '../types';
import {
  CHARACTER_ROLE_FILTER_OPTIONS,
  CHARACTER_ROLE_LABELS,
} from '../data/characterRoles';
import {
  syncCharacterRelations,
  removeCharacterFromAllRelations,
} from '../utils/characterRelations';
import { Users, Mars, Venus, Transgender, Plus, X } from 'lucide-react';
import {
  Card as UiCard,
  EmptyState,
  Sidebar,
  NavListItem,
  Input,
  Button,
  ConfirmModal,
} from './ui';
import CharacterEditModal from './CharacterEditModal';
import { CharacterAvatar } from './CharacterAvatar';

type FilterValue = CharacterRole | 'all' | `custom:${string}`;

interface CharacterManagerProps {
  characters: Character[];
  cards: Card[];
  onUpdateCharacters: (updatedCharacters: Character[]) => void;
  customRoles: string[];
  onUpdateCustomRoles: (roles: string[]) => void;
}

export default function CharacterManager({
  characters,
  cards,
  onUpdateCharacters,
  customRoles,
  onUpdateCustomRoles,
}: CharacterManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<FilterValue>('all');
  const [editingChar, setEditingChar] = useState<Character | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [addingCustomRole, setAddingCustomRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [editingRoleName, setEditingRoleName] = useState<string | null>(null);
  const [editRoleValue, setEditRoleValue] = useState('');
  const newRoleInputRef = useRef<HTMLInputElement>(null);
  const editRoleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (addingCustomRole) newRoleInputRef.current?.focus();
  }, [addingCustomRole]);

  useEffect(() => {
    if (editingRoleName !== null) editRoleInputRef.current?.focus();
  }, [editingRoleName]);

  const startEditRole = (role: string) => {
    setEditingRoleName(role);
    setEditRoleValue(role);
  };

  const commitEditRole = () => {
    if (editingRoleName === null) return;
    const next = editRoleValue.trim();
    if (next && next !== editingRoleName && !customRoles.includes(next)) {
      onUpdateCustomRoles(customRoles.map((r) => r === editingRoleName ? next : r));
      if (roleFilter === `custom:${editingRoleName}`) setRoleFilter(`custom:${next}`);
    }
    setEditingRoleName(null);
  };

  const commitNewRole = () => {
    const name = newRoleName.trim();
    if (name && !customRoles.includes(name)) {
      onUpdateCustomRoles([...customRoles, name]);
    }
    setNewRoleName('');
    setAddingCustomRole(false);
  };

  const removeCustomRole = (role: string) => {
    onUpdateCustomRoles(customRoles.filter((r) => r !== role));
    if (roleFilter === `custom:${role}`) setRoleFilter('all');
  };

  const plotCards = cards.filter((c) => c.type === 'plot');
  const totalPlots = plotCards.length;

  const roleCount = (key: FilterValue) => {
    if (key === 'all') return characters.length;
    if (key.startsWith('custom:')) {
      const customRole = key.slice(7);
      return characters.filter((c) => c.role === customRole).length;
    }
    return characters.filter((c) => c.role === key).length;
  };

  const getCharStats = (charId: string) => {
    const count = plotCards.filter((c) => c.characterTags?.includes(charId)).length;
    return { count, rate: totalPlots > 0 ? Math.round((count / totalPlots) * 100) : 0 };
  };

  const filtered = useMemo(() => {
    return characters.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q));
      let matchesRole = true;
      if (roleFilter === 'all') {
        matchesRole = true;
      } else if (roleFilter.startsWith('custom:')) {
        const customRole = roleFilter.slice(7);
        matchesRole = c.role === customRole;
      } else {
        matchesRole = c.role === roleFilter;
      }
      return matchesSearch && matchesRole;
    });
  }, [characters, searchQuery, roleFilter]);

  const handleOpenCreate = () => {
    setEditingChar(null);
    setIsCreating(true);
  };

  const handleOpenEdit = (char: Character) => {
    setEditingChar(char);
    setIsCreating(false);
  };

  const handleCloseModal = () => {
    setEditingChar(null);
    setIsCreating(false);
    setDeleteConfirm(false);
  };

  const handleSave = (characterData: Character, previousRelations?: Character['relations']) => {
    const charId = characterData.id;
    let updatedList = characters.some((c) => c.id === charId)
      ? characters.map((c) => (c.id === charId ? characterData : c))
      : [...characters, characterData];

    updatedList = syncCharacterRelations(
      updatedList,
      charId,
      characterData.relations || [],
      previousRelations
    );
    onUpdateCharacters(updatedList);
  };

  const handleDelete = () => {
    if (!editingChar) return;
    onUpdateCharacters(removeCharacterFromAllRelations(characters, editingChar.id));
    handleCloseModal();
  };

  const modalOpen = isCreating || editingChar !== null;

  const sidebarTools = (
    <div className="space-y-2 shrink-0">
      <Input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="搜尋角色…"
      />
      <Button size="sm" className="w-full" onClick={handleOpenCreate}>
        + 新增角色
      </Button>
    </div>
  );

  return (
    <div className="relative flex h-full overflow-hidden bg-app text-foreground">
      <Sidebar
        aria-label="角色定位"
        className="hidden w-72 shrink-0 flex-col gap-3 border-r bg-surface-muted/40 p-3 md:flex"
      >
        {sidebarTools}
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          {CHARACTER_ROLE_FILTER_OPTIONS.map(({ value, label }) => (
            <NavListItem
              key={value}
              active={roleFilter === value}
              trailing={roleCount(value)}
              onClick={() => setRoleFilter(value)}
            >
              {label}
            </NavListItem>
          ))}

          {customRoles.map((role) => (
            <div key={role} className="group/item">
              {editingRoleName === role ? (
                <input
                  ref={editRoleInputRef}
                  value={editRoleValue}
                  onChange={(e) => setEditRoleValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEditRole();
                    if (e.key === 'Escape') setEditingRoleName(null);
                  }}
                  onBlur={commitEditRole}
                  className="w-full rounded-lg px-2.5 py-1.5 text-xs text-foreground bg-surface-hover/50 outline-none"
                />
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  aria-current={roleFilter === `custom:${role}` ? 'true' : undefined}
                  className={`ui-nav-list-item${roleFilter === `custom:${role}` ? ' ui-nav-list-item-active' : ''}`}
                  onClick={() => {
                    if (roleFilter === `custom:${role}`) startEditRole(role);
                    else setRoleFilter(`custom:${role}`);
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.currentTarget.click(); }}
                >
                  <span className="min-w-0 truncate">{role}</span>
                  <span className="relative shrink-0 flex items-center justify-end text-xs text-muted" style={{ minWidth: '1.5rem' }}>
                    <span className="group-hover/item:invisible">{roleCount(`custom:${role}`)}</span>
                    <button
                      type="button"
                      aria-label={`刪除分類 ${role}`}
                      className="absolute inset-0 flex items-center justify-end invisible group-hover/item:visible text-muted hover:text-foreground"
                      onClick={(e) => { e.stopPropagation(); removeCustomRole(role); }}
                    >
                      <X size={11} />
                    </button>
                  </span>
                </div>
              )}
            </div>
          ))}

          {addingCustomRole ? (
            <input
              ref={newRoleInputRef}
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitNewRole();
                if (e.key === 'Escape') { setAddingCustomRole(false); setNewRoleName(''); }
              }}
              onBlur={commitNewRole}
              placeholder="分類名稱…"
              className="w-full rounded-lg px-2.5 py-1.5 text-xs text-foreground bg-surface-hover/50 outline-none placeholder:text-muted"
            />
          ) : (
            <button
              type="button"
              className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted hover:bg-surface-hover/50"
              onClick={() => setAddingCustomRole(true)}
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
            {CHARACTER_ROLE_FILTER_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setRoleFilter(value)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
                  roleFilter === value
                    ? 'bg-surface-muted font-medium text-foreground'
                    : 'text-muted'
                }`}
              >
                {label} ({roleCount(value)})
              </button>
            ))}
          </div>
        </div>

        <section aria-label="角色列表" className="flex-1 overflow-y-auto p-4">
          {characters.length === 0 ? (
            <EmptyState
              icon={<Users size={28} className="text-muted" />}
              title="尚無角色"
              hint="使用側欄「新增角色」建立第一位角色"
            />
          ) : filtered.length === 0 ? (
            <EmptyState title="找不到符合的角色" />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((char) => {
                const stats = getCharStats(char.id);
                return (
                  <UiCard
                    key={char.id}
                    variant="interactive"
                    padding="md"
                    onClick={() => handleOpenEdit(char)}
                    className="flex min-w-0 cursor-pointer flex-col gap-2 text-left"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <CharacterAvatar
                        name={char.name}
                        avatarColor={char.avatarColor}
                        avatarImage={char.avatarImage}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-foreground">{char.name}</h3>
                          {(() => {
                            const gender = char.profileFields?.find((f) => f.id === 'gender')?.value;
                            if (!gender) return null;
                            if (gender === '男性') return <Mars size={12} className="shrink-0 text-muted" />;
                            if (gender === '女性') return <Venus size={12} className="shrink-0 text-muted" />;
                            return <Transgender size={12} className="shrink-0 text-muted" />;
                          })()}
                        </div>
                        {(() => {
                          const role = char.role ? (CHARACTER_ROLE_LABELS[char.role as keyof typeof CHARACTER_ROLE_LABELS] ?? char.role) : null;
                          const occupation = char.profileFields?.find((f) => f.id === 'occupation')?.value?.trim();
                          const parts = [role, occupation].filter(Boolean);
                          return parts.length > 0 ? (
                            <p className="truncate text-xs text-muted">{parts.join(' · ')}</p>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    {char.description && (
                      <p className="text-xs leading-relaxed text-foreground-secondary">
                        {char.description}
                      </p>
                    )}
                    {(() => {
                      const mbti = char.profileFields?.find((f) => f.id === 'mbti')?.value;
                      const hasTags = char.tags && char.tags.length > 0;
                      if (!mbti && !hasTags) return null;
                      return (
                        <div className="flex flex-wrap gap-1">
                          {mbti && (
                            <span className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-muted">
                              {mbti}
                            </span>
                          )}
                          {char.tags?.map((tag) => (
                            <span key={tag} className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-muted">
                              {tag}
                            </span>
                          ))}
                        </div>
                      );
                    })()}
                    <p className="text-xs text-muted">
                      {stats.count} 場 · {stats.rate}%
                    </p>
                  </UiCard>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {modalOpen && (
        <CharacterEditModal
          character={editingChar}
          isNew={isCreating}
          characters={characters}
          customRoles={customRoles}
          onSave={handleSave}
          onDelete={
            editingChar
              ? () => setDeleteConfirm(true)
              : undefined
          }
          onClose={handleCloseModal}
        />
      )}

      <ConfirmModal
        open={deleteConfirm}
        title="確定刪除此角色？"
        message="刪除後無法復原，相關關係也會一併移除。"
        confirmLabel="刪除"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
