import { StoryProject } from '../types';

export const MAX_COVER_BYTES = 512 * 1024;

const coverKey = (projectId: string) => `story_cover_${projectId}`;

export function loadProjectCover(projectId: string): string | undefined {
  return localStorage.getItem(coverKey(projectId)) ?? undefined;
}

export function saveProjectCover(projectId: string, dataUrl: string | undefined) {
  if (dataUrl) localStorage.setItem(coverKey(projectId), dataUrl);
  else localStorage.removeItem(coverKey(projectId));
}

export function deleteProjectCover(projectId: string) {
  localStorage.removeItem(coverKey(projectId));
}

/** 寫入 story_projects_list 時移除 coverImage，避免 base64 撐爆配額 */
export function stripProjectCoverForStorage(project: StoryProject): StoryProject {
  if (!project.coverImage) return project;
  const { coverImage: _, ...rest } = project;
  return rest;
}

/** 合併獨立儲存的封面；若 list 內仍有舊版 inline coverImage 則遷移 */
export function hydrateProjectCover(project: StoryProject): StoryProject {
  const stored = loadProjectCover(project.id);
  if (stored) return { ...project, coverImage: stored };
  if (project.coverImage) {
    saveProjectCover(project.id, project.coverImage);
    return project;
  }
  const { coverImage: _, ...rest } = project;
  return rest;
}

export function readCoverImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_COVER_BYTES) {
      reject(new Error('COVER_TOO_LARGE'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('READ_FAILED'));
    };
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(file);
  });
}
