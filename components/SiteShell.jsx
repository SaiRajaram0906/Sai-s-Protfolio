'use client';

import dynamic from 'next/dynamic';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Loaded only when admin mode is opened, so visitors never download it.
const AdminPanel = dynamic(() => import('./admin/AdminPanel'), { ssr: false });

const ProjectsContext = createContext([]);

export const useProjects = () => useContext(ProjectsContext);

/** Project and technology totals for the stat cards. */
export function useProjectStats() {
  const projects = useProjects();
  return useMemo(
    () => ({
      projectCount: projects.length,
      techCount: new Set(projects.flatMap((project) => project.technologies)).size,
    }),
    [projects]
  );
}

/**
 * Holds the project data for the whole page. `?admin=true` swaps the site for the admin screen;
 * it grants no access by itself, because the server checks the session on every admin request.
 */
export default function SiteShell({ initialProjects, children }) {
  const [projects, setProjects] = useState(initialProjects);
  const [adminOpen, setAdminOpen] = useState(false);
  const [returnToWork, setReturnToWork] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('admin') === 'true') setAdminOpen(true);
  }, []);

  useEffect(() => {
    if (!returnToWork) return;
    document.getElementById('work')?.scrollIntoView({ behavior: 'instant' });
    setReturnToWork(false);
  }, [returnToWork]);

  const closeAdmin = () => {
    window.history.replaceState(null, '', '/#work');
    setAdminOpen(false);
    setReturnToWork(true);
  };

  if (adminOpen) return <AdminPanel onProjectsChange={setProjects} onClose={closeAdmin} />;

  return <ProjectsContext.Provider value={projects}>{children}</ProjectsContext.Provider>;
}
