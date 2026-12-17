'use client';

import styles from '../styles/page.module.css';
import { useProjectStats } from './SiteShell';
import useReveal from './useReveal';

const CERTIFICATIONS = [
  { title: 'Machine Learning Internship', org: 'Corizo' },
  { title: 'Data Analytics Job Simulation', org: 'Deloitte' },
  { title: '150 Days Badge', org: 'LeetCode' },
];

const CORE_COMPETENCIES = [
  'Data Processing',
  'Machine Learning',
  'Website Development',
  'Database Design',
  'Problem Solving',
  'Team Collaboration',
];

function CertIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" width="20" height="20">
      <circle cx="12" cy="8" r="5.5" />
      <path d="M8.5 13 7 21l5-2.5L17 21l-1.5-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AchievementIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" width="18" height="18">
      <path d="M5 4h14v5a7 7 0 0 1-14 0V4z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 6H3a3 3 0 0 0 3 3M19 6h2a3 3 0 0 1-3 3" strokeLinecap="round" />
      <path d="M12 16v4M9 21h6" strokeLinecap="round" />
    </svg>
  );
}

function MedalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" width="20" height="20">
      <circle cx="12" cy="15" r="5.5" />
      <path d="M9 10 5.5 3M15 10l3.5-7M9.5 3 12 8.5 14.5 3M12 13v4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const AWARDS = [
  {
    position: 'Winner',
    title: 'Gateway 2026',
    org: 'Online Hackathon',
    Icon: AchievementIcon,
  },
  {
    position: 'First Runner-up',
    title: 'LEAP Open House 2026',
    Icon: MedalIcon,
  },
  {
    position: 'Certified',
    title: 'AWS Certified AI Practitioner',
    org: 'Amazon Web Services',
    Icon: CertIcon,
  },
];

function AwardCard({ award, index }) {
  const [ref, visible] = useReveal(0.2);
  const { Icon } = award;

  return (
    <li
      ref={ref}
      className={`${styles.awardCard} ${visible ? styles.cardVisible : ''}`}
      style={{ transitionDelay: visible ? `${index * 90}ms` : '0ms' }}
    >
      <span className={styles.awardIcon}>
        <Icon />
      </span>
      <p className={styles.awardPosition}>{award.position}</p>
      <h3 className={styles.awardTitle}>{award.title}</h3>
      {award.org && <p className={styles.awardOrg}>{award.org}</p>}
    </li>
  );
}

export default function ProfileHighlights() {
  const [certRef, certVisible] = useReveal(0.2);
  const [achieveRef, achieveVisible] = useReveal(0.2);
  const [coreRef, coreVisible] = useReveal(0.2);
  const { projectCount } = useProjectStats();

  const achievements = [
    `Built ${projectCount}+ Projects`,
    'Robovanta State-Level Hackathon',
    'Full Stack Development',
    'Machine Learning Projects',
    'Database Automation Systems',
  ];

  return (
    <section id="achievements" className={styles.highlightsSection}>
      <header className={styles.highlightsHeader}>
        <p className={styles.sectionLabel}>Recognition</p>
        <h2 className={styles.sectionTitle}>Achievements</h2>
      </header>

      <ul className={styles.awardGrid}>
        {AWARDS.map((award, index) => (
          <AwardCard key={award.title} award={award} index={index} />
        ))}
      </ul>

      <div className={styles.highlightsGrid}>
        <div
          ref={certRef}
          className={`${styles.highlightCard} ${certVisible ? styles.cardVisible : ''}`}
        >
          <h3 className={styles.highlightCardTitle}>Certifications</h3>
          <div className={styles.certList}>
            {CERTIFICATIONS.map((cert) => (
              <div key={cert.title} className={styles.certItem}>
                <span className={styles.certIcon}>
                  <CertIcon />
                </span>
                <div>
                  <p className={styles.certTitle}>{cert.title}</p>
                  <p className={styles.certOrg}>{cert.org}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          ref={achieveRef}
          className={`${styles.highlightCard} ${achieveVisible ? styles.cardVisible : ''}`}
        >
          <h3 className={styles.highlightCardTitle}>Highlights</h3>
          <ul className={styles.achievementList}>
            {achievements.map((item) => (
              <li key={item}>
                <span className={styles.achievementIcon}>
                  <AchievementIcon />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={coreRef}
          className={`${styles.highlightCard} ${coreVisible ? styles.cardVisible : ''}`}
        >
          <h3 className={styles.highlightCardTitle}>Core Competencies</h3>
          <div className={styles.competencyPills}>
            {CORE_COMPETENCIES.map((item) => (
              <span key={item} className={styles.competencyPill}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
