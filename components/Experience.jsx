'use client';

import { useEffect, useState } from 'react';
import styles from '../styles/page.module.css';
import useReveal from './useReveal';

// Months are written as YYYY-MM. Leave `end` out for a role with no end date.
// Completed, Ongoing and Upcoming are worked out from today's date.
const INTERNSHIPS = [
  {
    role: 'Data Science Intern',
    org: 'ApproTech',
    start: '2026-12',
    end: '2027-01',
    details: ['Data Science'],
  },
  {
    role: 'Data Analyst Intern',
    org: 'Aenexz',
    start: '2026-09',
    end: '2026-11',
    details: ['Data Analytics'],
  },
  {
    role: 'Machine Learning Intern',
    org: 'Corizo',
    start: '2025-05',
    end: '2026-02',
    details: ['Machine Learning'],
    achievements: [
      'Completed an end-to-end data science workflow for a cardiovascular disease prediction project, from raw data collection to final documentation.',
      'Cleaned and preprocessed the data, engineered features, then trained multiple supervised learning models and evaluated their predictive performance.',
      'Documented the complete workflow and evaluation results so the work can be reproduced.',
    ],
  },
  {
    role: 'Machine Learning Intern',
    org: 'Tech Trios',
    start: '2026-01',
    end: '2026-01',
    details: ['Machine Learning', 'Offline internship'],
  },
];

const ACTIVITIES = [
  {
    role: 'Enactus Marketer',
    org: 'Rajalakshmi Engineering College',
    start: '2025-10',
    achievements: [
      'Work with a cross-functional student team to design and run marketing strategies for social impact initiatives.',
      'Build communication, teamwork and leadership skills through project execution and stakeholder outreach.',
    ],
  },
];

export const EXPERIENCE_ITEMS = [...INTERNSHIPS, ...ACTIVITIES];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatMonth = (value) => {
  const [year, month] = value.split('-');
  return `${MONTHS[month - 1]} ${year}`;
};

function formatPeriod({ start, end }) {
  if (start === end) return formatMonth(start);
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`;
}

function getStatus({ start, end }, month) {
  if (start > month) return 'Upcoming';
  return end && end < month ? 'Completed' : 'Ongoing';
}

function TimelineItem({ item, month, isLast }) {
  const [ref, visible] = useReveal(0.2);
  // The page is prebuilt, so the status is added in the browser, where the date is current.
  const status = month ? getStatus(item, month) : '';

  return (
    <li ref={ref} className={`${styles.timelineItem} ${visible ? styles.cardVisible : ''}`}>
      <div className={styles.timelineDotCol}>
        <div className={`${styles.timelineDot} ${status === 'Ongoing' ? styles.timelineDotActive : ''}`} />
        {!isLast && <div className={styles.timelineLine} />}
      </div>

      <div className={styles.timelineCard}>
        <div className={styles.timelineCardHeader}>
          <h3 className={styles.timelineRole}>{item.role}</h3>
          <span className={styles.timelinePeriod}>{formatPeriod(item)}</span>
        </div>
        <p className={styles.timelineOrg}>{item.org}</p>

        <ul className={styles.timelineTags} aria-label="Details">
          {status && (
            <li className={status === 'Completed' ? undefined : styles.timelineTagActive}>{status}</li>
          )}
          {item.details?.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>

        {item.achievements && (
          <ul className={styles.experienceBulletList}>
            {item.achievements.map((achievement) => (
              <li key={achievement} className={styles.experienceBulletItem}>
                <span className={styles.experienceBulletDot} />
                {achievement}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

function Timeline({ items, month }) {
  return (
    <ol className={styles.timelineWrap}>
      {items.map((item, index) => (
        <TimelineItem
          key={`${item.org}-${item.start}`}
          item={item}
          month={month}
          isLast={index === items.length - 1}
        />
      ))}
    </ol>
  );
}

export default function Experience() {
  const [month, setMonth] = useState('');

  useEffect(() => {
    const today = new Date();
    setMonth(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  }, []);

  return (
    <section id="experience" className={styles.experienceSection}>
      <p className={styles.sectionLabel}>Experience</p>
      <h2 className={styles.sectionTitle}>Internship Experience</h2>
      <Timeline items={INTERNSHIPS} month={month} />

      <h2 className={styles.timelineGroupTitle}>College activities</h2>
      <Timeline items={ACTIVITIES} month={month} />
    </section>
  );
}
