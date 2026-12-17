'use client';

import { useEffect, useState } from 'react';
import styles from '../styles/SiteNav.module.css';

const LINKS = [
  { id: 'work', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'learning', label: 'Learning' },
  { id: 'contact', label: 'Contact' },
];

/** Appears once the visitor scrolls past the hero, which has its own buttons. */
export default function SiteNav() {
  const [shown, setShown] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const work = document.getElementById('work');
      const pastHero = Boolean(work) && work.getBoundingClientRect().top <= 120;
      setShown(pastHero);
      if (!pastHero) setMenuOpen(false);

      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const current = LINKS.filter(({ id }) => {
        const section = document.getElementById(id);
        return section && section.getBoundingClientRect().top <= window.innerHeight * 0.4;
      }).pop();
      setActive(atEnd ? 'contact' : current?.id ?? '');
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className={`${styles.bar} ${shown ? styles.shown : ''}`}>
      <div className={styles.inner}>
        <a href="#top" className={styles.brand}>
          Sai Rajaram
        </a>

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav id="site-menu" aria-label="Main" className={`${styles.links} ${menuOpen ? styles.open : ''}`}>
          {LINKS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className={styles.link}
              aria-current={active === id ? 'true' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </a>
          ))}
          <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className={styles.resume}>
            Resume
          </a>
        </nav>
      </div>
    </header>
  );
}
