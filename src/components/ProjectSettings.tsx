import React, { useRef, useState } from 'react';
import { StoryProject, Script, WhiteboardItem } from '../types';
import { DEFAULT_THEME_COLOR } from '../design/theme';
import { ProjectCoverFields } from './ProjectCoverFields';
import {
  Button,
  Input,
  AutoResizeTextarea,
  Label,
  ConfirmModal,
  Divider,
  ChipInput,
} from './ui';
import { exportProjectBundle, importProjectBundle } from '../lib/projectStorage';

interface ProjectSettingsProps {
  project: StoryProject;
  onUpdateProject: (proj: StoryProject) => void;
  onClearData: () => void;
  onDeleteProject: () => void;
  cards: import('../types').Card[];
  relationships: import('../types').Relationship[];
  characters: import('../types').Character[];
  worldTerms: import('../types').WorldTerm[];
  scripts: Script[];
  activeScriptId: string;
  whiteboardItems: WhiteboardItem[];
  onImportData: (data: {
    cards: import('../types').Card[];
    relationships: import('../types').Relationship[];
    characters: import('../types').Character[];
    worldTerms: import('../types').WorldTerm[];
    project: StoryProject;
    scripts?: Script[];
    activeScriptId?: string;
    whiteboardItems?: WhiteboardItem[];
  }) => void;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold text-foreground">{children}</p>;
}

export default function ProjectSettings({
  project,
  onUpdateProject,
  onClearData,
  onDeleteProject,
  cards,
  relationships,
  characters,
  worldTerms,
  scripts,
  activeScriptId,
  whiteboardItems,
  onImportData,
}: ProjectSettingsProps) {
  const [clearConfirm, setClearConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const themeColor = project.themeColor || DEFAULT_THEME_COLOR;

  const touchProject = (patch: Partial<StoryProject>) => {
    onUpdateProject({
      ...project,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExport = () => {
    exportProjectBundle({
      project,
      cards,
      relationships,
      characters,
      worldTerms,
      whiteboardItems,
      scripts,
      activeScriptId,
    });
  };

  const handleImportFile = async (file: File) => {
    try {
      const data = await importProjectBundle(file);
      onImportData(data);
      setImportError(null);
    } catch {
      setImportError('無法匯入：檔案格式不正確');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 pb-dock">
      <div className="mx-auto max-w-xl space-y-6 text-left">
        <section className="space-y-4">
          <SectionTitle>專案資訊</SectionTitle>

          <div className="space-y-1">
            <Label htmlFor="proj-title">標題</Label>
            <Input
              id="proj-title"
              value={project.title}
              onChange={(e) => touchProject({ title: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="proj-desc">說明</Label>
            <AutoResizeTextarea
              id="proj-desc"
              value={project.description}
              onChange={(e) => touchProject({ description: e.target.value })}
              className="min-h-[80px]"
            />
          </div>

          <ChipInput
            id="proj-tags"
            label="標籤"
            values={project.tags ?? []}
            onChange={(tags) => touchProject({ tags })}
            placeholder="輸入後按 Enter 新增…"
          />

          <ProjectCoverFields
            themeColor={themeColor}
            coverImage={project.coverImage}
            onThemeColorChange={(hex) => touchProject({ themeColor: hex })}
            onCoverImageChange={(coverImage) => touchProject({ coverImage })}
          />
        </section>

        <Divider />

        <section className="space-y-3">
          <SectionTitle>資料管理</SectionTitle>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleExport}>
              匯出 JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={() => importRef.current?.click()}>
              匯入 JSON
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleImportFile(file);
              }}
            />
          </div>

          {importError && <p className="text-xs text-danger">{importError}</p>}

          {project.updatedAt && (
            <p className="text-xs text-muted">
              上次更新：{new Date(project.updatedAt).toLocaleString('zh-TW')}
            </p>
          )}
        </section>

        <Divider />

        <section className="space-y-3">
          <SectionTitle>危險操作</SectionTitle>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" size="sm" onClick={() => setClearConfirm(true)}>
              清空專案資料
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteConfirm(true)}>
              刪除專案
            </Button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={clearConfirm}
        title="確定清空專案資料？"
        message="將清除所有卡片、角色、世界觀與連線，專案設定保留。"
        confirmLabel="清空"
        onConfirm={() => {
          onClearData();
          setClearConfirm(false);
        }}
        onCancel={() => setClearConfirm(false)}
      />

      <ConfirmModal
        open={deleteConfirm}
        title="確定刪除專案？"
        message="此操作無法復原。"
        confirmLabel="刪除"
        confirmText={project.title}
        onConfirm={() => {
          onDeleteProject();
          setDeleteConfirm(false);
        }}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
