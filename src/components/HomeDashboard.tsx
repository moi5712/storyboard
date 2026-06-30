import React, { useMemo } from 'react';
import { StoryProject } from '../types';
import { MEDIA_LEVELS } from '../data/templates';
import { buildAllProjectStats, formatProjectDate } from '../utils/projectStats';
import { resolveThemeColor } from '../design/theme';
import { Button, Card, Badge, Divider, EmptyState } from './ui';

interface HomeDashboardProps {
  projects: StoryProject[];
  onOpenProject: (id: string) => void;
  onCreateProject: () => void;
}

export default function HomeDashboard({
  projects,
  onOpenProject,
  onCreateProject,
}: HomeDashboardProps) {
  const statsMap = useMemo(
    () => buildAllProjectStats(projects.map((p) => p.id)),
    [projects]
  );

  return (
    <div className="app-shell relative flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-6 px-10 pt-16 pb-12 md:flex-row md:items-end">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
          故事板 StoryBoard
        </h1>
        <Button size="lg" onClick={onCreateProject}>
          創建新劇本
        </Button>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 overflow-y-auto px-10 pb-20">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((proj) => {
            const stats = statsMap.get(proj.id) ?? { sceneCount: 0, characterCount: 0 };
            const themeColor = resolveThemeColor(proj);
            const updatedLabel = formatProjectDate(proj.updatedAt);

            return (
              <Card
                key={proj.id}
                variant="interactive"
                padding="none"
                onClick={() => onOpenProject(proj.id)}
                className="flex min-w-0 flex-col justify-between overflow-hidden"
              >
                <div
                  className="h-24 w-full shrink-0 bg-cover bg-center"
                  style={{
                    backgroundColor: proj.coverImage ? undefined : themeColor,
                    backgroundImage: proj.coverImage ? `url(${proj.coverImage})` : undefined,
                  }}
                />
                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="flex flex-col gap-3">
                    <div className="flex min-h-[25px] items-center">
                      <Badge>{MEDIA_LEVELS[proj.mediaType]?.typeLabel || '劇本'}</Badge>
                    </div>
                    <div className="space-y-1">
                      <h2 className="line-clamp-1 text-lg font-bold text-foreground">{proj.title}</h2>
                      {proj.description && (
                        <p className="line-clamp-2 text-xs text-foreground-secondary">{proj.description}</p>
                      )}
                    </div>
                  </div>
                  <Divider className="pt-3 text-xs text-muted">
                    <span>
                      {stats.sceneCount} 場景 · {stats.characterCount} 角色
                      {updatedLabel ? ` · ${updatedLabel}` : ''}
                    </span>
                  </Divider>
                </div>
              </Card>
            );
          })}

          {projects.length === 0 && (
            <EmptyState
              tinted
              className="col-span-full"
              title="尚無劇本"
              hint="點擊「創建新劇本」開始你的第一個故事"
            />
          )}
        </div>
      </main>
    </div>
  );
}
