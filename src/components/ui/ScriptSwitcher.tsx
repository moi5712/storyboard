import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Copy, FilePlus, Pencil, Trash2 } from 'lucide-react';
import type { MediaType, Script, TheoryTemplate } from '../../types';
import { MEDIA_TYPE_OPTIONS } from '../../data/templates';
import { createBlankScript, duplicateScript } from '../../utils/scriptCards';
import { Button } from './Button';
import { ConfirmModal } from './ConfirmModal';
import { Input } from './Input';
import { AnchorDropdown, MenuItem } from './menu';
import { ModalOverlay, ModalBox } from './Modal';
import { cn } from '../../lib/cn';

interface ScriptSwitcherProps {
  scripts: Script[];
  activeScriptId: string;
  templates: TheoryTemplate[];
  onSelectScript: (id: string) => void;
  onUpdateScripts: (scripts: Script[]) => void;
  onScriptTemplateChange?: (scriptId: string, fromId: string, toId: string) => void;
}

function DockSelectButton({
  label,
  title,
  open,
  onToggle,
}: {
  label: string;
  title?: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      size="sm"
      variant="secondary"
      type="button"
      aria-expanded={open}
      className="max-w-none shrink-0 whitespace-nowrap"
      title={title ?? label}
      data-no-pan
      data-page-dock
      onPointerDown={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <span>{label}</span>
      <ChevronDown size={12} className="ml-1 shrink-0 opacity-60" />
    </Button>
  );
}

export function ScriptSwitcher({
  scripts,
  activeScriptId,
  templates,
  onSelectScript,
  onUpdateScripts,
  onScriptTemplateChange,
}: ScriptSwitcherProps) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? scripts[0];

  const updateScript = (scriptId: string, patch: Partial<Script>) => {
    onUpdateScripts(scripts.map((s) => (s.id === scriptId ? { ...s, ...patch } : s)));
  };

  const handleAddBlank = () => {
    const next = createBlankScript(`劇本 ${scripts.length + 1}`, {
      mediaType: activeScript?.mediaType,
      templateId: activeScript?.templateId,
      timelineTotal: activeScript?.timelineTotal,
    });
    onUpdateScripts([...scripts, next]);
    onSelectScript(next.id);
    setScriptOpen(false);
  };

  const handleDuplicate = () => {
    if (!activeScript) return;
    const next = duplicateScript(activeScript, `${activeScript.name} 副本`);
    onUpdateScripts([...scripts, next]);
    onSelectScript(next.id);
    setScriptOpen(false);
  };

  const confirmRename = () => {
    if (!renameId) return;
    const name = renameValue.trim();
    if (name) updateScript(renameId, { name });
    setRenameId(null);
    setRenameValue('');
  };

  const confirmDelete = () => {
    if (!deleteId || scripts.length <= 1) return;
    const next = scripts.filter((s) => s.id !== deleteId);
    onUpdateScripts(next);
    if (activeScriptId === deleteId) {
      onSelectScript(next[0]!.id);
    }
    setDeleteId(null);
    setScriptOpen(false);
  };

  if (!activeScript) return null;

  const activeMediaLabel =
    MEDIA_TYPE_OPTIONS.find((opt) => opt.value === activeScript.mediaType)?.label ?? '媒體';
  const activeTemplate = templates.find((t) => t.id === activeScript.templateId) ?? templates[0];
  const activeTemplateLabel = activeTemplate?.name ?? '模板';

  return (
    <>
      <div className="flex shrink-0 flex-nowrap items-center gap-2">
        <AnchorDropdown
          open={scriptOpen}
          onOpenChange={setScriptOpen}
          placement="top"
          align="center"
          portal
          panelClassName="min-w-[12rem] max-w-[16rem]"
          trigger={
            <DockSelectButton
              label={activeScript.name}
              open={scriptOpen}
              onToggle={() => {
                setMediaOpen(false);
                setTemplateOpen(false);
                setScriptOpen((prev) => !prev);
              }}
            />
          }
        >
          {scripts.map((script) => (
            <div
              key={script.id}
              className={cn(
                'flex w-full items-center gap-1 px-3 py-2 text-xs text-foreground hover:bg-surface-muted hover:text-foreground',
                script.id === activeScriptId && 'bg-surface-muted font-semibold'
              )}
            >
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="min-w-0 flex-1 truncate text-left"
                onClick={() => {
                  onSelectScript(script.id);
                  setScriptOpen(false);
                }}
              >
                {script.name}
              </button>
              <div className="flex shrink-0 items-center gap-px">
                <button
                  type="button"
                  aria-label="重新命名"
                  className="inline-flex shrink-0 items-center justify-center rounded p-1 text-muted hover:text-foreground"
                  onClick={() => {
                    setRenameId(script.id);
                    setRenameValue(script.name);
                    setScriptOpen(false);
                  }}
                >
                  <Pencil size={11} />
                </button>
                {scripts.length > 1 && (
                  <button
                    type="button"
                    aria-label="刪除劇本"
                    className="inline-flex shrink-0 items-center justify-center rounded p-1 text-muted hover:text-danger"
                    onClick={() => setDeleteId(script.id)}
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            </div>
          ))}
          <div className="my-1 border-t border-border" />
          <MenuItem onClick={handleAddBlank}>
            <FilePlus size={13} className="mr-1.5 inline shrink-0" />
            新增空白劇本
          </MenuItem>
          <MenuItem onClick={handleDuplicate}>
            <Copy size={13} className="mr-1.5 inline shrink-0" />
            從目前劇本複製
          </MenuItem>
        </AnchorDropdown>

        <AnchorDropdown
          open={mediaOpen}
          onOpenChange={setMediaOpen}
          placement="top"
          align="center"
          portal
          panelClassName="min-w-[10rem]"
          trigger={
            <DockSelectButton
              label={activeMediaLabel}
              title={`媒體類型：${activeMediaLabel}`}
              open={mediaOpen}
              onToggle={() => {
                setScriptOpen(false);
                setTemplateOpen(false);
                setMediaOpen((prev) => !prev);
              }}
            />
          }
        >
          {MEDIA_TYPE_OPTIONS.map(({ value, label }) => (
            <MenuItem
              key={value}
              className={cn(activeScript.mediaType === value && 'bg-surface-muted font-semibold')}
              onClick={() => {
                updateScript(activeScript.id, { mediaType: value as MediaType });
                setMediaOpen(false);
              }}
            >
              {label}
            </MenuItem>
          ))}
        </AnchorDropdown>

        <AnchorDropdown
          open={templateOpen}
          onOpenChange={setTemplateOpen}
          placement="top"
          align="center"
          portal
          panelClassName="min-w-[12rem] max-w-[16rem]"
          trigger={
            <DockSelectButton
              label={activeTemplateLabel}
              title={`結構模板：${activeTemplateLabel}`}
              open={templateOpen}
              onToggle={() => {
                setScriptOpen(false);
                setMediaOpen(false);
                setTemplateOpen((prev) => !prev);
              }}
            />
          }
        >
          {templates.map((template) => (
            <MenuItem
              key={template.id}
              className={cn(
                activeScript.templateId === template.id && 'bg-surface-muted font-semibold'
              )}
              onClick={() => {
                if (template.id !== activeScript.templateId) {
                  onScriptTemplateChange?.(activeScript.id, activeScript.templateId, template.id);
                }
                setTemplateOpen(false);
              }}
            >
              {template.name}
            </MenuItem>
          ))}
        </AnchorDropdown>
      </div>

      {renameId &&
        createPortal(
          <ModalOverlay onClose={() => { setRenameId(null); setRenameValue(''); }}>
            <ModalBox className="max-w-sm space-y-4 p-6 text-left">
              <h4 className="text-base font-bold text-foreground">重新命名劇本</h4>
              <Input
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmRename();
                }}
              />
              <div className="flex items-center gap-2.5 pt-2">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => { setRenameId(null); setRenameValue(''); }}>
                  取消
                </Button>
                <Button size="sm" className="flex-1" onClick={confirmRename}>
                  確定
                </Button>
              </div>
            </ModalBox>
          </ModalOverlay>,
          document.body
        )}

      {deleteId !== null &&
        createPortal(
          <ConfirmModal
            open
            title="確定刪除此劇本？"
            message="卡片資料不會刪除，僅移除此劇本的結構與正文版本。"
            confirmLabel="刪除"
            onConfirm={confirmDelete}
            onCancel={() => setDeleteId(null)}
          />,
          document.body
        )}
    </>
  );
}
