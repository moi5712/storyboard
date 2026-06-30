import { useState, useEffect, useCallback, type Dispatch, type SetStateAction } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { StoryProject } from './types';
import { DEFAULT_PROJECT } from './data/templates';
import HomeDashboard from './components/HomeDashboard';
import Workspace from './components/Workspace';
import CreateProjectModal, { CreateProjectPayload } from './components/CreateProjectModal';
import { isWorkspaceTab, projectPath } from './routes';
import { migrateProject } from './utils/projectStats';
import {
  deleteProjectFromIndexedDB,
  saveProjectToIndexedDB,
} from './lib/projectStorage';
import {
  deleteProjectCover,
  hydrateProjectCover,
  saveProjectCover,
  stripProjectCoverForStorage,
} from './lib/projectCover';
import {
  ensureDefaultDemoProject,
  needsAppDataReset,
  resetAppToSingleDemoProject,
} from './lib/seedDefaultProject';

function loadInitialProjects(): StoryProject[] {
  if (needsAppDataReset()) {
    return [hydrateProjectCover(migrateProject(DEFAULT_PROJECT))];
  }

  const raw = localStorage.getItem('story_projects_list');
  if (raw) {
    return (JSON.parse(raw) as StoryProject[]).map((p) => hydrateProjectCover(migrateProject(p)));
  }

  const legacy = localStorage.getItem('story_project');
  if (legacy) return [hydrateProjectCover(migrateProject(JSON.parse(legacy)))];

  return [hydrateProjectCover(migrateProject(DEFAULT_PROJECT))];
}

export default function App() {
  const [projects, setProjects] = useState<StoryProject[]>(loadInitialProjects);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = needsAppDataReset()
      ? resetAppToSingleDemoProject()
      : ensureDefaultDemoProject(projects);

    void bootstrap.then((nextProjects) => {
      if (cancelled) return;
      if (
        nextProjects.length !== projects.length ||
        JSON.stringify(nextProjects.map((p) => p.id)) !==
          JSON.stringify(projects.map((p) => p.id))
      ) {
        setProjects(nextProjects);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    for (const project of projects) {
      saveProjectCover(project.id, project.coverImage);
    }
    localStorage.setItem(
      'story_projects_list',
      JSON.stringify(projects.map(stripProjectCoverForStorage))
    );
  }, [projects]);

  const handleUpdateProject = useCallback((updatedProject: StoryProject) => {
    saveProjectCover(updatedProject.id, updatedProject.coverImage);
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === updatedProject.id);
      if (idx === -1) return prev;
      const current = prev[idx]!;
      const stripUpdatedAt = (p: StoryProject) => {
        const { updatedAt: _, ...rest } = p;
        return JSON.stringify(rest);
      };
      if (
        stripUpdatedAt(current) === stripUpdatedAt(updatedProject) &&
        current.updatedAt === updatedProject.updatedAt
      ) {
        return prev;
      }
      return prev.map((p) => (p.id === updatedProject.id ? updatedProject : p));
    });
  }, []);

  const handleDeleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    localStorage.removeItem(`story_cards_${id}`);
    localStorage.removeItem(`story_relationships_${id}`);
    localStorage.removeItem(`story_characters_${id}`);
    localStorage.removeItem(`story_world_terms_${id}`);
    deleteProjectCover(id);
    void deleteProjectFromIndexedDB(id);
  }, []);

  return (
    <div className="app-shell">
      <Routes>
        <Route
          path="/"
          element={
            <HomeRoute projects={projects} setProjects={setProjects} />
          }
        />
        <Route
          path="/project/:projectId/:tab?"
          element={
            <ProjectRoute
              projects={projects}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function HomeRoute({
  projects,
  setProjects,
}: {
  projects: StoryProject[];
  setProjects: Dispatch<SetStateAction<StoryProject[]>>;
}) {
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);

  const handleCreateProject = (payload: CreateProjectPayload) => {
    const now = new Date().toISOString();
    const id = `proj-${Date.now()}`;
    const newProject: StoryProject = {
      id,
      createdAt: now.split('T')[0],
      updatedAt: now,
      ...payload,
    };
    saveProjectCover(id, newProject.coverImage);
    setProjects((prev) => [newProject, ...prev]);
    void saveProjectToIndexedDB(id, {
      project: stripProjectCoverForStorage(newProject),
      cards: [],
      relationships: [],
      characters: [],
      worldTerms: [],
    });
    navigate(projectPath(id));
  };

  return (
    <>
      <HomeDashboard
        projects={projects}
        onOpenProject={(id) => navigate(projectPath(id))}
        onCreateProject={() => setCreateOpen(true)}
      />
      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateProject}
        existingProjectTitles={projects.map((p) => p.title)}
      />
    </>
  );
}

function ProjectRoute({
  projects,
  onUpdateProject,
  onDeleteProject,
}: {
  projects: StoryProject[];
  onUpdateProject: (project: StoryProject) => void;
  onDeleteProject: (id: string) => void;
}) {
  const { projectId, tab } = useParams<{ projectId: string; tab?: string }>();
  const navigate = useNavigate();
  const activeProject = projects.find((p) => p.id === projectId);

  if (!activeProject) {
    return <Navigate to="/" replace />;
  }

  if (!tab) {
    return <Navigate to={projectPath(projectId!)} replace />;
  }

  if (!isWorkspaceTab(tab)) {
    return <Navigate to={projectPath(projectId!)} replace />;
  }

  return (
    <Workspace
      key={projectId}
      projectConfig={activeProject}
      activeTab={tab}
      onTabChange={(nextTab) => navigate(projectPath(projectId!, nextTab))}
      onUpdateProject={onUpdateProject}
      onDeleteProject={() => {
        onDeleteProject(projectId!);
        navigate('/');
      }}
      onBackToHome={() => navigate('/')}
    />
  );
}
