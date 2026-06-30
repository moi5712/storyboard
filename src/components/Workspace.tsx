import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  DEFAULT_CARDS,
  DEFAULT_RELATIONSHIPS,
  DEFAULT_CHARACTERS,
  DEFAULT_WORLD_TERMS,
  BUILT_IN_TEMPLATES,
  DEFAULT_PROJECT,
} from '../data/templates';
import { Card, Relationship, Character, WorldTerm, WhiteboardItem, Script, StoryProject } from '../types';
import {
  getActiveScript,
  getPlotCardsForScript,
  getPlotLinkTargetIds,
  mergePlotLinksIntoOverlay,
  migrateProjectToScripts,
  removeCardFromAllScripts,
  remapScriptOverlaysOnTemplateChange,
  sanitizePlotLinks,
  sanitizeAllScriptsPlotLinks,
  applyPlotLinksToCard,
} from '../utils/scriptCards';
import Whiteboard from './Whiteboard';
import PlotEditor from './PlotEditor';
import CharacterManager from './CharacterManager';
import WorldBuilder from './WorldBuilder';
import ProjectSettings from './ProjectSettings';
import CardDetailModal from './CardDetailModal';
import { Copy, Download, Check, ArrowLeft, Undo2, Redo2 } from 'lucide-react';
import { migrateCards } from '../utils/cardColors';
import { serializeSceneSection, getExportFormatHint } from '../utils/bodyExport';
import { WorkspaceTab } from '../routes';
import { buildThemeVars, resolveThemeColor } from '../design/theme';
import { useWorkspaceHistory, touchProjectUpdated } from '../hooks/useWorkspaceHistory';
import { saveProjectToIndexedDB, loadProjectFromIndexedDB } from '../lib/projectStorage';
import {
  IconButton,
  NavTabs,
  Panel,
  SegmentedControl,
  SegmentedItem,
  Label,
  Textarea,
  ConfirmModal,
} from './ui';

interface WorkspaceProps {
  projectConfig: StoryProject;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onUpdateProject: (proj: StoryProject) => void;
  onDeleteProject: () => void;
  onBackToHome: () => void;
}

export default function Workspace({
  projectConfig,
  activeTab,
  onTabChange,
  onUpdateProject,
  onDeleteProject,
  onBackToHome,
}: WorkspaceProps) {
  const projectId = projectConfig.id;

  const loadData = <T,>(key: string, defaultData: T): T => {
    const raw = localStorage.getItem(`story_${key}_${projectId}`);
    return raw ? JSON.parse(raw) : defaultData;
  };

  const [cards, setCards] = useState<Card[]>(() => migrateCards(loadData<Card[]>('cards', [])));
  const [relationships, setRelationships] = useState<Relationship[]>(() => loadData('relationships', []));
  const [characters, setCharacters] = useState<Character[]>(() => loadData('characters', []));
  const [worldTerms, setWorldTerms] = useState<WorldTerm[]>(() => loadData('world_terms', []));
  const [whiteboardItems, setWhiteboardItems] = useState<WhiteboardItem[]>(() => loadData('whiteboard_items', []));

  const initialCardsForScripts = migrateCards(loadData<Card[]>('cards', []));
  const [scripts, setScripts] = useState<Script[]>(() => {
    const saved = loadData<Script[]>('scripts', []);
    if (saved.length > 0) return saved;
    return migrateProjectToScripts(initialCardsForScripts, projectConfig).scripts;
  });
  const [activeScriptId, setActiveScriptId] = useState<string>(() => {
    const savedActive = localStorage.getItem(`story_active_script_${projectId}`);
    const savedScripts = loadData<Script[]>('scripts', []);
    if (savedActive && savedScripts.some((s) => s.id === savedActive)) return savedActive;
    if (savedScripts.length > 0) return savedScripts[0]!.id;
    return migrateProjectToScripts(initialCardsForScripts, projectConfig).activeScriptId;
  });

  const [isDataLoaded, setIsDataLoaded] = useState(false);

  const activeScript = useMemo(
    () => getActiveScript(scripts, activeScriptId),
    [scripts, activeScriptId]
  );

  useEffect(() => {
    let cancelled = false;

    const seedDefaultDemo = () => {
      setCards(DEFAULT_CARDS);
      setRelationships(DEFAULT_RELATIONSHIPS);
      setCharacters(DEFAULT_CHARACTERS);
      setWorldTerms(DEFAULT_WORLD_TERMS);
      const migrated = migrateProjectToScripts(DEFAULT_CARDS, projectConfig);
      setScripts(migrated.scripts);
      setActiveScriptId(migrated.activeScriptId);
    };

    (async () => {
      const hasLocalCards = !!localStorage.getItem(`story_cards_${projectId}`);

      if (
        !hasLocalCards &&
        projectId === DEFAULT_PROJECT.id &&
        cards.length === 0
      ) {
        seedDefaultDemo();
        setIsDataLoaded(true);
        return;
      }

      if (!hasLocalCards && cards.length === 0 && relationships.length === 0) {
        const bundle = await loadProjectFromIndexedDB(projectId);
        if (cancelled) return;
        if (bundle) {
          setCards(migrateCards(bundle.cards ?? []));
          setRelationships(bundle.relationships ?? []);
          setCharacters(bundle.characters ?? []);
          setWorldTerms(bundle.worldTerms ?? []);
          setWhiteboardItems(bundle.whiteboardItems ?? []);
          if (bundle.scripts?.length) {
            setScripts(bundle.scripts);
            setActiveScriptId(bundle.activeScriptId ?? bundle.scripts[0]!.id);
          } else {
            const migrated = migrateProjectToScripts(migrateCards(bundle.cards ?? []), bundle.project);
            setScripts(migrated.scripts);
            setActiveScriptId(migrated.activeScriptId);
          }
          setIsDataLoaded(true);
          return;
        }
      }

      if (!cancelled) setIsDataLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const sanitizedPlotLinksRef = useRef(false);

  useEffect(() => {
    sanitizedPlotLinksRef.current = false;
  }, [projectId]);

  useEffect(() => {
    if (!isDataLoaded || sanitizedPlotLinksRef.current) return;
    sanitizedPlotLinksRef.current = true;
    setScripts((prev) => sanitizeAllScriptsPlotLinks(prev, cards));
  }, [isDataLoaded, cards]);

  const [activeModalCard, setActiveModalCard] = useState<Card | null>(null);
  const [isCopyingFeedback, setIsCopyingFeedback] = useState(false);
  const [deleteCardConfirm, setDeleteCardConfirm] = useState(false);

  const snapshot = useMemo(
    () => ({ cards, relationships, characters, worldTerms, whiteboardItems, scripts, activeScriptId }),
    [cards, relationships, characters, worldTerms, whiteboardItems, scripts, activeScriptId]
  );

  const projectConfigRef = useRef(projectConfig);
  projectConfigRef.current = projectConfig;

  const handleRestore = useCallback((snap: typeof snapshot) => {
    setCards(snap.cards);
    setRelationships(snap.relationships);
    setCharacters(snap.characters);
    setWorldTerms(snap.worldTerms);
    setWhiteboardItems(snap.whiteboardItems ?? []);
    const restoredScripts = snap.scripts ?? [];
    if (restoredScripts.length > 0) {
      setScripts(restoredScripts);
      if (snap.activeScriptId) setActiveScriptId(snap.activeScriptId);
    } else {
      const migrated = migrateProjectToScripts(snap.cards, projectConfigRef.current);
      setScripts(migrated.scripts);
      setActiveScriptId(migrated.activeScriptId);
    }
  }, []);

  const { undo, redo, canUndo, canRedo } = useWorkspaceHistory(snapshot, handleRestore);

  const onUpdateProjectRef = useRef(onUpdateProject);
  onUpdateProjectRef.current = onUpdateProject;

  const skipInitialBumpRef = useRef(true);
  const lastPersistedDataSigRef = useRef<string | null>(null);
  const bumpDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isDataLoaded) return;

    const dataSig = JSON.stringify({
      cards,
      relationships,
      characters,
      worldTerms,
      whiteboardItems,
      scripts,
      activeScriptId,
    });

    localStorage.setItem(`story_cards_${projectId}`, JSON.stringify(cards));
    localStorage.setItem(`story_relationships_${projectId}`, JSON.stringify(relationships));
    localStorage.setItem(`story_characters_${projectId}`, JSON.stringify(characters));
    localStorage.setItem(`story_world_terms_${projectId}`, JSON.stringify(worldTerms));
    localStorage.setItem(`story_whiteboard_items_${projectId}`, JSON.stringify(whiteboardItems));
    localStorage.setItem(`story_scripts_${projectId}`, JSON.stringify(scripts));
    localStorage.setItem(`story_active_script_${projectId}`, activeScriptId);

    saveProjectToIndexedDB(projectId, {
      project: projectConfigRef.current,
      cards,
      relationships,
      characters,
      worldTerms,
      whiteboardItems,
      scripts,
      activeScriptId,
    });

    if (skipInitialBumpRef.current) {
      skipInitialBumpRef.current = false;
      lastPersistedDataSigRef.current = dataSig;
      return;
    }

    if (lastPersistedDataSigRef.current === dataSig) {
      return;
    }

    lastPersistedDataSigRef.current = dataSig;

    if (bumpDebounceRef.current) clearTimeout(bumpDebounceRef.current);
    bumpDebounceRef.current = setTimeout(() => {
      bumpDebounceRef.current = null;
      onUpdateProjectRef.current(touchProjectUpdated(projectConfigRef.current));
    }, 400);

    return () => {
      if (bumpDebounceRef.current) clearTimeout(bumpDebounceRef.current);
    };
  }, [cards, relationships, characters, worldTerms, whiteboardItems, scripts, activeScriptId, projectId, isDataLoaded]);

  // 設定 tab 變更（標題/主題色等）時同步 IndexedDB，不 bump updatedAt
  const projectMetaSigRef = useRef('');
  useEffect(() => {
    if (!isDataLoaded) return;
    const metaSig = JSON.stringify({
      title: projectConfig.title,
      description: projectConfig.description,
      themeColor: projectConfig.themeColor,
      templateId: projectConfig.templateId,
      mediaType: projectConfig.mediaType,
      updatedAt: projectConfig.updatedAt,
    });
    if (metaSig === projectMetaSigRef.current) return;
    projectMetaSigRef.current = metaSig;
    saveProjectToIndexedDB(projectId, {
      project: projectConfig,
      cards,
      relationships,
      characters,
      worldTerms,
      whiteboardItems,
      scripts,
      activeScriptId,
    });
  }, [projectConfig, cards, relationships, characters, worldTerms, whiteboardItems, scripts, activeScriptId, projectId, isDataLoaded]);

  const handleUpdateProject = useCallback((updated: StoryProject) => {
    onUpdateProjectRef.current(touchProjectUpdated(updated));
  }, []);

  const handleScriptTemplateChange = useCallback(
    (scriptId: string, fromId: string, toId: string) => {
      setScripts((prev) =>
        prev.map((s) => {
          if (s.id !== scriptId) return s;
          return remapScriptOverlaysOnTemplateChange(s, cards, fromId, toId, BUILT_IN_TEMPLATES);
        })
      );
    },
    [cards]
  );

  const handleOpenCardDetail = (card: Card) => setActiveModalCard(card);

  const modalAllCards = useMemo(() => {
    if (!activeScript) return cards;
    const plotEffective = getPlotCardsForScript(cards, activeScript);
    const plotIds = new Set(plotEffective.map((c) => c.id));
    return cards.map((c) => (plotIds.has(c.id) ? plotEffective.find((p) => p.id === c.id)! : c));
  }, [cards, activeScript]);

  const handleSaveCardDetail = ({
    card: updatedCard,
    scriptBodies,
    scriptPlotLinks,
  }: {
    card: Card;
    scriptBodies?: { scriptId: string; body?: import('../data/bodyBlocks').CardBody }[];
    scriptPlotLinks?: { scriptId: string; plotLinks?: import('../types').PlotCardLink[] }[];
  }) => {
    setCards((prevCards) => {
      const validIds = getPlotLinkTargetIds(prevCards, updatedCard.id);
      const resolvedScriptId = getActiveScript(scripts, activeScriptId)?.id;
      const linksFromScript = scriptPlotLinks?.find((u) => u.scriptId === resolvedScriptId)?.plotLinks;
      const savedPlotLinks =
        updatedCard.type === 'plot'
          ? sanitizePlotLinks(linksFromScript ?? updatedCard.plotLinks, validIds)
          : undefined;
      const finalCard = applyPlotLinksToCard(updatedCard, savedPlotLinks);

      const nextCards = prevCards.map((c) => (c.id === finalCard.id ? finalCard : c));
      if (scriptBodies?.length || scriptPlotLinks?.length) {
        setScripts((prevScripts) =>
          prevScripts.map((s) => {
            const bodyUpdate = scriptBodies?.find((u) => u.scriptId === s.id);
            const linksUpdate = scriptPlotLinks?.find((u) => u.scriptId === s.id);
            if (!bodyUpdate && !linksUpdate) return s;
            const existing = s.cardOverlays[updatedCard.id] ?? {
              included: false,
              order: updatedCard.order ?? 0,
            };
            let nextOverlay = { ...existing };
            if (bodyUpdate) {
              nextOverlay = { ...nextOverlay, body: bodyUpdate.body };
            }
            if (linksUpdate) {
              nextOverlay = mergePlotLinksIntoOverlay(
                nextOverlay,
                sanitizePlotLinks(linksUpdate.plotLinks, validIds)
              );
            }
            return {
              ...s,
              cardOverlays: {
                ...s.cardOverlays,
                [updatedCard.id]: nextOverlay,
              },
            };
          })
        );
      }
      return nextCards;
    });
  };

  const handleDeleteCard = () => {
    if (!activeModalCard) return;
    const id = activeModalCard.id;
    setCards(cards.filter((c) => c.id !== id));
    setRelationships(relationships.filter((r) => r.fromId !== id && r.toId !== id));
    setScripts((prev) => removeCardFromAllScripts(prev, id));
    setActiveModalCard(null);
    setDeleteCardConfirm(false);
  };

  const handleClearData = () => {
    setCards([]);
    setRelationships([]);
    setCharacters([]);
    setWorldTerms([]);
    setWhiteboardItems([]);
    const migrated = migrateProjectToScripts([], projectConfig);
    setScripts(migrated.scripts);
    setActiveScriptId(migrated.activeScriptId);
  };

  const getLinearScriptText = (format: 'fountain' | 'outline') => {
    const script = activeScript ?? getActiveScript(scripts, activeScriptId);
    if (!script) return '';
    const template = BUILT_IN_TEMPLATES.find((t) => t.id === script.templateId) || BUILT_IN_TEMPLATES[0];
    const plotCards = getPlotCardsForScript(cards, script);
    const sorted = [...plotCards].sort((a, b) => {
      const stageA = template.stages.findIndex((s) => s.id === a.stageId);
      const stageB = template.stages.findIndex((s) => s.id === b.stageId);
      if (stageA !== stageB) return stageA - stageB;
      return a.order - b.order;
    });

    if (format === 'fountain') {
      let text = `Title: ${projectConfig.title}\nDescription: ${projectConfig.description || ''}\n\n`;
      sorted.forEach((scene, index) => {
        text += serializeSceneSection({
          scene,
          index,
          mediaType: script.mediaType,
          format: 'fountain',
          characters,
          worldTerms,
        });
      });
      return text;
    }
    let text = `# ${projectConfig.title}\n\n`;
    sorted.forEach((scene, index) => {
      text += serializeSceneSection({
        scene,
        index,
        mediaType: script.mediaType,
        format: 'outline',
        characters,
        worldTerms,
      });
    });
    return text;
  };

  const [activeExportFormat, setActiveExportFormat] = useState<'fountain' | 'outline'>('fountain');
  const compiledScriptText = getLinearScriptText(activeExportFormat);

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(compiledScriptText);
    setIsCopyingFeedback(true);
    setTimeout(() => setIsCopyingFeedback(false), 2000);
  };

  const handleDownloadFile = () => {
    const extension = activeExportFormat === 'fountain' ? 'fountain' : 'md';
    const blob = new Blob([compiledScriptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectConfig.title || 'script'}_compiled.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const themeStyle = buildThemeVars(resolveThemeColor(projectConfig));

  return (
    <div className="app-shell flex flex-col" style={themeStyle}>
      <Panel className="relative z-20">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 justify-self-start">
            <IconButton
              aria-label="返回大廳"
              onClick={onBackToHome}
              className="shrink-0 hover:bg-transparent"
            >
              <ArrowLeft size={16} />
            </IconButton>
            <span
              className="min-w-0 max-w-[7rem] truncate text-sm font-semibold text-foreground sm:max-w-[10rem] md:max-w-xs"
              title={projectConfig.title || '未命名故事'}
            >
              {projectConfig.title || '未命名故事'}
            </span>
          </div>

          <NavTabs
            className="max-w-[min(100vw-8rem,42rem)] justify-self-center"
            items={[
              { id: 'board', label: '故事板' },
              { id: 'editor', label: '情節' },
              { id: 'characters', label: '角色' },
              { id: 'world', label: '世界觀' },
              { id: 'export', label: '匯出' },
              { id: 'settings', label: '設定' },
            ]}
            active={activeTab}
            onChange={(id) => onTabChange(id as WorkspaceTab)}
          />

          <div className="flex items-center gap-0.5 justify-self-end">
            <IconButton
              aria-label="復原"
              onClick={undo}
              disabled={!canUndo}
              title="Ctrl+Z"
              className={`transition-none hover:bg-transparent ${
                canUndo
                  ? 'text-foreground-secondary hover:text-foreground'
                  : 'text-muted/35 hover:text-muted/35'
              }`}
            >
              <Undo2 size={15} />
            </IconButton>
            <IconButton
              aria-label="重做"
              onClick={redo}
              disabled={!canRedo}
              title="Ctrl+Shift+Z"
              className={`transition-none hover:bg-transparent ${
                canRedo
                  ? 'text-foreground-secondary hover:text-foreground'
                  : 'text-muted/35 hover:text-muted/35'
              }`}
            >
              <Redo2 size={15} />
            </IconButton>
          </div>
        </div>
      </Panel>

      <main className="relative min-h-0 flex-1 overflow-hidden">
        {activeTab === 'board' && (
          <Whiteboard
            cards={cards}
            relationships={relationships}
            characters={characters}
            worldTerms={worldTerms}
            whiteboardItems={whiteboardItems}
            templates={BUILT_IN_TEMPLATES}
            activeTemplateId={activeScript?.templateId ?? projectConfig.templateId}
            themeColor={resolveThemeColor(projectConfig)}
            onUpdateCards={setCards}
            onUpdateRelationships={setRelationships}
            onUpdateWhiteboardItems={setWhiteboardItems}
            onOpenCardDetail={handleOpenCardDetail}
          />
        )}

        {activeTab === 'editor' && activeScript && (
          <PlotEditor
            project={projectConfig}
            activeScript={activeScript}
            scripts={scripts}
            cards={cards}
            relationships={relationships}
            characters={characters}
            worldTerms={worldTerms}
            templates={BUILT_IN_TEMPLATES}
            onUpdateCards={setCards}
            onUpdateScripts={setScripts}
            onSelectScript={setActiveScriptId}
            onScriptTemplateChange={handleScriptTemplateChange}
            onOpenCardDetail={handleOpenCardDetail}
          />
        )}

        {activeTab === 'characters' && (
          <CharacterManager
            characters={characters}
            cards={cards}
            onUpdateCharacters={setCharacters}
            customRoles={projectConfig.customCharacterRoles ?? []}
            onUpdateCustomRoles={(roles) =>
              onUpdateProject({ ...projectConfig, customCharacterRoles: roles })
            }
          />
        )}

        {activeTab === 'world' && (
          <WorldBuilder
            worldTerms={worldTerms}
            characters={characters}
            onUpdateWorldTerms={setWorldTerms}
            customCategories={projectConfig.customWorldCategories ?? []}
            onUpdateCustomCategories={(cats) =>
              onUpdateProject({ ...projectConfig, customWorldCategories: cats })
            }
          />
        )}

        {activeTab === 'export' && (
          <div className="flex h-full flex-col overflow-hidden p-6">
            <div className="mx-auto flex h-full min-h-0 w-full max-w-xl flex-col gap-6 text-left">
              <section className="shrink-0 space-y-2">
                <Label>匯出格式</Label>
                {activeScript && (
                  <p className="text-xs text-muted">目前劇本：{activeScript.name}</p>
                )}
                <SegmentedControl>
                  <SegmentedItem
                    active={activeExportFormat === 'fountain'}
                    onClick={() => setActiveExportFormat('fountain')}
                  >
                    Fountain (.fountain)
                  </SegmentedItem>
                  <SegmentedItem
                    active={activeExportFormat === 'outline'}
                    onClick={() => setActiveExportFormat('outline')}
                  >
                    Markdown (.md)
                  </SegmentedItem>
                </SegmentedControl>
                {activeScript && (
                  <p className="text-xs text-muted leading-relaxed">
                    {getExportFormatHint(activeScript.mediaType, activeExportFormat)}
                  </p>
                )}
              </section>

              <section className="flex min-h-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="export-preview">檔案預覽</Label>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <IconButton
                      aria-label={isCopyingFeedback ? '已複製' : '複製'}
                      title={isCopyingFeedback ? '已複製' : '複製'}
                      onClick={handleCopyToClipboard}
                    >
                      {isCopyingFeedback ? (
                        <Check size={15} className="text-success" />
                      ) : (
                        <Copy size={15} />
                      )}
                    </IconButton>
                    <IconButton aria-label="下載" title="下載" onClick={handleDownloadFile}>
                      <Download size={15} />
                    </IconButton>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-hidden rounded-lg bg-surface-muted">
                  <Textarea
                    id="export-preview"
                    readOnly
                    value={compiledScriptText}
                    spellCheck={false}
                    className="h-full min-h-0 overflow-y-auto rounded-lg font-mono text-xs leading-relaxed read-only:cursor-text read-only:bg-surface-muted read-only:focus-visible:ring-0"
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <ProjectSettings
            project={projectConfig}
            onUpdateProject={handleUpdateProject}
            onClearData={handleClearData}
            onDeleteProject={onDeleteProject}
            cards={cards}
            relationships={relationships}
            characters={characters}
            worldTerms={worldTerms}
            scripts={scripts}
            activeScriptId={activeScriptId}
            whiteboardItems={whiteboardItems}
            onImportData={(data) => {
              setCards(data.cards);
              setRelationships(data.relationships);
              setCharacters(data.characters);
              setWorldTerms(data.worldTerms);
              if (data.whiteboardItems) setWhiteboardItems(data.whiteboardItems);
              if (data.scripts?.length) {
                setScripts(sanitizeAllScriptsPlotLinks(data.scripts, data.cards));
                setActiveScriptId(data.activeScriptId ?? data.scripts[0]!.id);
              } else {
                const migrated = migrateProjectToScripts(data.cards, data.project);
                setScripts(migrated.scripts);
                setActiveScriptId(migrated.activeScriptId);
              }
              handleUpdateProject(data.project);
            }}
          />
        )}
      </main>

      {activeModalCard && (
        <CardDetailModal
          card={activeModalCard}
          onClose={() => setActiveModalCard(null)}
          onSave={handleSaveCardDetail}
          onDelete={() => setDeleteCardConfirm(true)}
          onNavigate={(card) => setActiveModalCard(card)}
          characters={characters}
          worldTerms={worldTerms}
          templates={BUILT_IN_TEMPLATES}
          activeTemplateId={activeScript?.templateId ?? projectConfig.templateId}
          mediaType={activeScript?.mediaType ?? projectConfig.mediaType}
          allCards={modalAllCards}
          scripts={scripts}
          activeScriptId={activeScriptId}
          onSaveCharacter={(char) =>
            setCharacters((prev) => prev.map((c) => (c.id === char.id ? char : c)))
          }
          onSaveWorldTerm={(term) =>
            setWorldTerms((prev) => prev.map((t) => (t.id === term.id ? term : t)))
          }
        />
      )}

      <ConfirmModal
        open={deleteCardConfirm}
        title="確定刪除此卡片？"
        confirmLabel="刪除"
        onConfirm={handleDeleteCard}
        onCancel={() => setDeleteCardConfirm(false)}
      />
    </div>
  );
}
