'use client';

import { useState } from 'react';
import pageStyles from '../styles/page.module.css';
import styles from '../styles/projects.module.css';
import { CATEGORIES } from '../lib/projectSchema';
import ProjectCard, { ProjectLinks } from './ProjectCard';
import ProjectDetails from './ProjectDetails';
import { useProjects } from './SiteShell';

/** Keeps the two-column grid free of gaps: the first card leads, and an odd one out spans the row. */
function layoutFor(index, total) {
  if (index === 0) return 'lead';
  return index === total - 1 && total % 2 === 0 ? 'wide' : undefined;
}

function CompactProject({ project, onOpen }) {
  return (
    <li className={styles.row}>
      <div>
        <h4 className={styles.rowTitle}>{project.name}</h4>
        {project.label && <p className={styles.rowLabel}>{project.label}</p>}
      </div>
      <p className={styles.rowSummary}>{project.summary}</p>
      <div className={styles.actions}>
        <ProjectLinks project={project} />
        <button type="button" className={styles.detailsButton} onClick={() => onOpen(project)}>
          View details
          <span className={styles.srOnly}>of {project.name}</span>
        </button>
      </div>
    </li>
  );
}

export default function ProjectDashboard() {
  const projects = useProjects();
  const [category, setCategory] = useState('all');
  const [hasFiltered, setHasFiltered] = useState(false);
  const [openProject, setOpenProject] = useState(null);

  const filters = [
    { id: 'all', label: 'All', count: projects.length },
    ...CATEGORIES.map(({ id, label }) => ({
      id,
      label,
      count: projects.filter((project) => project.categories.includes(id)).length,
    })),
  ].filter(({ id, count }) => id === 'all' || count > 0);

  // Falls back to every project if the chosen category has since been emptied.
  const selected = filters.some(({ id }) => id === category) ? category : 'all';
  const shown = projects.filter((project) => selected === 'all' || project.categories.includes(selected));
  const featured = shown.filter((project) => project.featured);
  const more = shown.filter((project) => !project.featured);

  return (
    <div className={styles.projects}>
      <header className={styles.header}>
        <div>
          <p className={pageStyles.sectionLabel}>Selected Work</p>
          <h2 className={pageStyles.sectionTitle}>Projects &amp; Experiments</h2>
        </div>
        <p className={styles.intro}>
          Full-stack products, machine learning and data analytics, each built around a specific problem.
        </p>
      </header>

      {projects.length === 0 ? (
        <p className={styles.empty}>New projects are on the way.</p>
      ) : (
        <div className={styles.filters} role="group" aria-label="Filter projects by category">
          {filters.map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              className={styles.filter}
              aria-pressed={selected === id}
              onClick={() => {
                setCategory(id);
                setHasFiltered(true);
              }}
            >
              {label}
              <span className={styles.filterCount}>{count}</span>
            </button>
          ))}
        </div>
      )}

      {featured.length > 0 && (
        <div className={styles.grid}>
          {featured.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              layout={layoutFor(index, featured.length)}
              fadeIn={!hasFiltered}
              onOpen={setOpenProject}
            />
          ))}
        </div>
      )}

      {more.length > 0 && (
        <section className={styles.more}>
          <h3 className={styles.moreHeading}>More projects</h3>
          <ul className={styles.rows}>
            {more.map((project) => (
              <CompactProject key={project.id} project={project} onOpen={setOpenProject} />
            ))}
          </ul>
        </section>
      )}

      {openProject && <ProjectDetails project={openProject} onClose={() => setOpenProject(null)} />}
    </div>
  );
}
