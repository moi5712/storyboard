export type PlotEditorView = 'stages' | 'timeline' | 'document';

const storageKey = (projectId: string) => `story_plot_editor_view_${projectId}`;

export function getPlotEditorView(projectId: string): PlotEditorView {
  try {
    const raw = localStorage.getItem(storageKey(projectId));
    if (raw === 'stages' || raw === 'timeline' || raw === 'document') return raw;
  } catch {
    /* ignore */
  }
  return 'stages';
}

export function setPlotEditorView(projectId: string, view: PlotEditorView) {
  try {
    localStorage.setItem(storageKey(projectId), view);
  } catch {
    /* ignore */
  }
}
