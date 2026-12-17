'use client';

import { useEffect, useState } from 'react';
import styles from '../styles/projects.module.css';
import useReveal from './useReveal';

const CARD_FEATURES = 4;
const LEAD_FEATURES = 6;
const CARD_TECHNOLOGIES = 8;

export function GithubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M8 5h11v11M19 5 5 19" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The project's screenshot, or a named placeholder when it has none or the file fails to load. */
export function ProjectPreview({ project }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [project.imageUrl]);

  return (
    <div className={styles.preview}>
      {project.imageUrl && !failed ? (
        <img
          ref={(node) => {
            // Catches images that failed before React attached onError.
            if (node?.complete && node.naturalWidth === 0) setFailed(true);
          }}
          src={project.imageUrl}
          alt={project.imageAlt || `${project.name} screenshot`}
          width="1280"
          height="800"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className={styles.placeholder} aria-hidden="true">
          {project.name || 'Project'}
        </div>
      )}
    </div>
  );
}

/** Live demo and GitHub buttons. A button is left out when its link has not been added. */
export function ProjectLinks({ project }) {
  return (
    <>
      {project.demoUrl && (
        <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className={styles.demoButton}>
          Live demo
          <ExternalIcon />
          <span className={styles.srOnly}>of {project.name}, opens in a new tab</span>
        </a>
      )}
      {project.githubUrl && (
        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className={styles.codeButton}>
          <GithubIcon />
          GitHub
          <span className={styles.srOnly}>repository for {project.name}, opens in a new tab</span>
        </a>
      )}
    </>
  );
}

export function TechList({ items, max = items.length }) {
  const hidden = items.length - max;
  return (
    <ul className={styles.techList} aria-label="Technologies">
      {items.slice(0, max).map((item) => (
        <li key={item}>{item}</li>
      ))}
      {hidden > 0 && <li>+{hidden} more</li>}
    </ul>
  );
}

/** `layout` is "lead" for the main project, "wide" for a full-width row, otherwise a standard card. */
export default function ProjectCard({ project, layout, fadeIn = true, onOpen }) {
  const [ref, seen] = useReveal();
  const visible = seen || !fadeIn;

  return (
    <article
      ref={ref}
      className={`${styles.card} ${layout ? styles[layout] : ''} ${visible ? styles.visible : ''}`}
    >
      <ProjectPreview project={project} />

      <div className={styles.cardBody}>
        {project.label && <p className={styles.label}>{project.label}</p>}
        <h3 className={styles.cardTitle}>{project.name}</h3>
        <p className={styles.summary}>{project.summary}</p>

        {project.features.length > 0 && (
          <ul className={styles.features} aria-label="Key features">
            {project.features.slice(0, layout === 'lead' ? LEAD_FEATURES : CARD_FEATURES).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        )}

        <TechList items={project.technologies} max={CARD_TECHNOLOGIES} />

        <div className={styles.cardFooter}>
          {project.note && <p className={styles.note}>{project.note}</p>}
          <div className={styles.actions}>
            <ProjectLinks project={project} />
            <button type="button" className={styles.detailsButton} onClick={() => onOpen(project)}>
              View details
              <span className={styles.srOnly}>of {project.name}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
