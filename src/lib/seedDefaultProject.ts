import {
  DEFAULT_PROJECT,
  DEFAULT_CARDS,
  DEFAULT_CHARACTERS,
  DEFAULT_WORLD_TERMS,
  DEFAULT_RELATIONSHIPS,
} from '../data/templates';
import { migrateCards } from '../utils/cardColors';
import { migrateProject } from '../utils/projectStats';
import type { StoryProject } from '../types';
import { hydrateProjectCover, stripProjectCoverForStorage } from './projectCover';
import {
  clearAllProjectsFromIndexedDB,
  loadProjectFromIndexedDB,
  saveProjectToIndexedDB,
} from './projectStorage';

export const DEFAULT_DEMO_PROJECT_ID = DEFAULT_PROJECT.id;

/** 每次更新範本內容時遞增此版本號，以強制重新寫入範本資料 */
const DEMO_SEED_VERSION = '3';
const DEMO_SEED_VERSION_KEY = `story_demo_seed_version_${DEFAULT_DEMO_PROJECT_ID}`;

/** 遞增此版本號可觸發一次性資料重製，僅保留單一範例專案 */
const APP_DATA_VERSION = 'single-demo-1';
const APP_DATA_VERSION_KEY = 'story_app_data_version';

export function needsAppDataReset(): boolean {
  return localStorage.getItem(APP_DATA_VERSION_KEY) !== APP_DATA_VERSION;
}

export function clearAllLocalStoryData(): void {
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('story_')) keysToRemove.push(key);
  }
  for (const key of keysToRemove) localStorage.removeItem(key);
}

function isDemoDataStale(): boolean {
  return localStorage.getItem(DEMO_SEED_VERSION_KEY) !== DEMO_SEED_VERSION;
}

function clearDemoData(projectId: string): void {
  localStorage.removeItem(`story_cards_${projectId}`);
  localStorage.removeItem(`story_relationships_${projectId}`);
  localStorage.removeItem(`story_characters_${projectId}`);
  localStorage.removeItem(`story_world_terms_${projectId}`);
}

async function seedDemoProjectData(demoProject: StoryProject): Promise<void> {
  const cards = migrateCards(DEFAULT_CARDS);
  localStorage.setItem(`story_cards_${DEFAULT_DEMO_PROJECT_ID}`, JSON.stringify(cards));
  localStorage.setItem(
    `story_relationships_${DEFAULT_DEMO_PROJECT_ID}`,
    JSON.stringify(DEFAULT_RELATIONSHIPS)
  );
  localStorage.setItem(
    `story_characters_${DEFAULT_DEMO_PROJECT_ID}`,
    JSON.stringify(DEFAULT_CHARACTERS)
  );
  localStorage.setItem(
    `story_world_terms_${DEFAULT_DEMO_PROJECT_ID}`,
    JSON.stringify(DEFAULT_WORLD_TERMS)
  );
  localStorage.setItem(DEMO_SEED_VERSION_KEY, DEMO_SEED_VERSION);

  await saveProjectToIndexedDB(DEFAULT_DEMO_PROJECT_ID, {
    project: stripProjectCoverForStorage(demoProject),
    cards,
    relationships: DEFAULT_RELATIONSHIPS,
    characters: DEFAULT_CHARACTERS,
    worldTerms: DEFAULT_WORLD_TERMS,
  });
}

/** 清除所有專案資料，僅保留預設範例專案 */
export async function resetAppToSingleDemoProject(): Promise<StoryProject[]> {
  clearAllLocalStoryData();
  await clearAllProjectsFromIndexedDB();

  const demoProject = hydrateProjectCover(migrateProject(DEFAULT_PROJECT));
  localStorage.setItem(
    'story_projects_list',
    JSON.stringify([stripProjectCoverForStorage(demoProject)])
  );
  await seedDemoProjectData(demoProject);
  localStorage.setItem(APP_DATA_VERSION_KEY, APP_DATA_VERSION);

  return [demoProject];
}

export async function ensureDefaultDemoProject(
  projects: StoryProject[]
): Promise<StoryProject[]> {
  const demoProject = hydrateProjectCover(migrateProject(DEFAULT_PROJECT));
  const hasProject = projects.some((p) => p.id === DEFAULT_DEMO_PROJECT_ID);
  const nextProjects = hasProject ? projects : [demoProject, ...projects];

  if (isDemoDataStale()) {
    clearDemoData(DEFAULT_DEMO_PROJECT_ID);
  } else if (localStorage.getItem(`story_cards_${DEFAULT_DEMO_PROJECT_ID}`)) {
    return nextProjects;
  }

  const bundle = await loadProjectFromIndexedDB(DEFAULT_DEMO_PROJECT_ID);
  if (bundle?.cards?.length && !isDemoDataStale()) {
    return nextProjects;
  }

  await seedDemoProjectData(demoProject);
  return nextProjects;
}
