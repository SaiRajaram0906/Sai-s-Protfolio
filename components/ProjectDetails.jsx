'use client';

import { useLayoutEffect, useRef } from 'react';
import styles from '../styles/projects.module.css';
import { ProjectLinks, ProjectPreview, TechList } from './ProjectCard';

/** Plain text with blank lines between paragraphs. Lines that start with "- " become a list. */
function FormattedText({ text }) {
  return text
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      if (!lines.every((line) => line.startsWith('- '))) return <p key={block}>{block}</p>;
      return (
        <ul key={block} className={styles.features}>
          {lines.map((line) => (
            <li key={line}>{line.slice(2)}</li>
          ))}
        </ul>
      );
    });
}

/** Uses the native dialog element, which handles focus, Escape and the backdrop. */
export default function ProjectDetails({ project, onClose }) {
  const dialogRef = useRef(null);

  // A layout effect closes the dialog before it is removed, so focus returns to the button that opened it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    document.body.classList.add('modal-open');
    return () => {
      document.body.classList.remove('modal-open');
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="project-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.dialogInner}>
        <div className={styles.dialogHeader}>
          <div>
            {project.label && <p className={styles.label}>{project.label}</p>}
            <h2 id="project-details-title" className={styles.dialogTitle}>
              {project.name}
            </h2>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Close details">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {project.imageUrl && <ProjectPreview project={project} />}

        <div className={styles.dialogText}>
          <FormattedText text={project.description} />
        </div>

        {project.note && <p className={styles.note}>{project.note}</p>}

        {project.sections?.map((section) => (
          <section key={section.title}>
            <h3 className={styles.dialogHeading}>{section.title}</h3>
            <div className={styles.dialogText}>
              <FormattedText text={section.body} />
            </div>
          </section>
        ))}

        {project.features.length > 0 && (
          <section>
            <h3 className={styles.dialogHeading}>Key features</h3>
            <ul className={styles.features}>
              {project.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className={styles.dialogHeading}>Technologies</h3>
          <TechList items={project.technologies} />
        </section>

        {(project.demoUrl || project.githubUrl) && (
          <div className={styles.dialogActions}>
            <ProjectLinks project={project} />
          </div>
        )}
      </div>
    </dialog>
  );
}
