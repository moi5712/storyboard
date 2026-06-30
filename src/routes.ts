export const WORKSPACE_TABS = ['board', 'editor', 'characters', 'world', 'export', 'settings'] as const;
export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

export function isWorkspaceTab(value: string | undefined): value is WorkspaceTab {
  return WORKSPACE_TABS.includes(value as WorkspaceTab);
}

export function projectPath(projectId: string, tab: WorkspaceTab = 'board') {
  return `/project/${projectId}/${tab}`;
}
