import { DEFAULT_THEME_COLOR } from '../design/theme';

import { StoryProject } from '../types';



export type ProjectStats = {

  sceneCount: number;

  characterCount: number;

};



export function buildAllProjectStats(projectIds: string[]): Map<string, ProjectStats> {

  const map = new Map<string, ProjectStats>();

  let cardsByProject: Record<string, { type?: string }[]> = {};

  let charsByProject: Record<string, unknown[]> = {};



  try {

    for (let i = 0; i < localStorage.length; i++) {

      const key = localStorage.key(i);

      if (!key) continue;

      const cardsMatch = key.match(/^story_cards_(.+)$/);

      if (cardsMatch) {

        const raw = localStorage.getItem(key);

        if (raw) cardsByProject[cardsMatch[1]!] = JSON.parse(raw);

        continue;

      }

      const charsMatch = key.match(/^story_characters_(.+)$/);

      if (charsMatch) {

        const raw = localStorage.getItem(key);

        if (raw) charsByProject[charsMatch[1]!] = JSON.parse(raw);

      }

    }

  } catch {

    // ignore parse errors

  }



  for (const id of projectIds) {

    const cards = cardsByProject[id] ?? [];

    const characters = charsByProject[id] ?? [];

    map.set(id, {

      sceneCount: cards.filter((c) => c.type === 'plot').length,

      characterCount: characters.length,

    });

  }



  return map;

}



export function formatProjectDate(iso?: string): string {

  if (!iso) return '';

  try {

    return new Date(iso).toLocaleDateString('zh-TW', {

      year: 'numeric',

      month: 'short',

      day: 'numeric',

    });

  } catch {

    return iso;

  }

}



export function migrateProject(project: StoryProject): StoryProject {

  const legacyCover = (project as StoryProject & { coverColor?: string }).coverColor;

  const themeColor = project.themeColor || legacyCover || DEFAULT_THEME_COLOR;

  const { coverColor: _, ...rest } = project as StoryProject & { coverColor?: string };

  return {

    ...rest,

    themeColor,

    updatedAt: project.updatedAt || project.createdAt,

  };

}

