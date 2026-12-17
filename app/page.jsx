import VideoIntro from '../components/VideoIntro';
import ProjectDashboard from '../components/ProjectDashboard';
import ProfileCard from '../components/ProfileCard';
import TechStack from '../components/TechStack';
import Experience from '../components/Experience';
import ProfileHighlights from '../components/ProfileHighlights';
import CurrentlyLearning from '../components/CurrentlyLearning';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';
import SiteNav from '../components/SiteNav';
import SiteShell from '../components/SiteShell';
import { listProjects } from '../lib/projectStore';
import styles from '../styles/page.module.css';

export const metadata = {
  title: 'Sai Rajaram — Creative Technologist',
  description: 'Full-Stack Developer & Creative Technologist',
};

// The page is prebuilt with its projects, and rebuilt whenever the admin screen saves a change.
export const dynamic = 'force-static';

export default async function Home() {
  const projects = await listProjects();

  return (
    <SiteShell initialProjects={projects}>
      <SiteNav />
      <main id="top">
        <VideoIntro />

        <section id="work" className={styles.nextSection}>
          <ProjectDashboard />

          <div id="skills" className={styles.workHeaderGrid}>
            <TechStack />
            <ProfileCard />
          </div>
        </section>

        <Experience />

        <ProfileHighlights />

        <CurrentlyLearning />

        <ContactSection />

        <Footer />
      </main>
    </SiteShell>
  );
}
