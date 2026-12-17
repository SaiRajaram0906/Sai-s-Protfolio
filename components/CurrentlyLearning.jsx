'use client';

import styles from '../styles/page.module.css';
import useReveal from './useReveal';

// To show an official logo, save it in public/brands and add, for example, logo: '/brands/aws.svg'.
const LEARNING = [
  { name: 'AWS Cloud Practitioner', status: 'Preparing for certification', brand: 'AWS' },
  { name: 'SAP Business Data Cloud', status: 'Currently learning', brand: 'SAP' },
];

export default function CurrentlyLearning() {
  const [ref, visible] = useReveal(0.2);

  return (
    <section id="learning" className={styles.learningSection}>
      <div ref={ref} className={styles.learningInner}>
        <h2 className={styles.learningTitle}>Currently Learning</h2>
        <ul className={styles.learningGrid}>
          {LEARNING.map((item, index) => (
            <li
              key={item.name}
              className={`${styles.learningCard} ${visible ? styles.cardVisible : ''}`}
              style={{ transitionDelay: visible ? `${index * 90}ms` : '0ms' }}
            >
              <span className={styles.learningBrand} aria-hidden="true">
                {item.logo ? <img src={item.logo} alt="" /> : item.brand}
              </span>
              <div>
                <h3 className={styles.learningName}>{item.name}</h3>
                <p className={styles.learningStatus}>
                  <span className={styles.learningDot} />
                  {item.status}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
