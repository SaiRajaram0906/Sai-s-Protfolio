import { Pool } from 'pg';
import { PARKEASE, SEED_PROJECTS } from './seedProjects';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

export const hasDatabase = Boolean(connectionString);

// Kept on globalThis so that hot reloads in development reuse one pool.
const shared = (globalThis.__portfolioDb ??= { pool: null, ready: null });

function getPool() {
  if (!shared.pool) {
    shared.pool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 10000,
    });
    shared.pool.on('error', (error) => console.error('Idle database client error:', error.message));
  }
  return shared.pool;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS projects (
    id            text PRIMARY KEY,
    name          text NOT NULL,
    label         text NOT NULL DEFAULT '',
    categories    text[] NOT NULL DEFAULT '{}',
    summary       text NOT NULL,
    description   text NOT NULL,
    note          text NOT NULL DEFAULT '',
    technologies  text[] NOT NULL DEFAULT '{}',
    features      text[] NOT NULL DEFAULT '{}',
    image_url     text NOT NULL DEFAULT '',
    image_alt     text NOT NULL DEFAULT '',
    demo_url      text NOT NULL DEFAULT '',
    github_url    text NOT NULL DEFAULT '',
    featured      boolean NOT NULL DEFAULT false,
    position      integer NOT NULL DEFAULT 0,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE projects ADD COLUMN IF NOT EXISTS sections jsonb NOT NULL DEFAULT '[]';
  CREATE TABLE IF NOT EXISTS project_images (
    id          uuid PRIMARY KEY,
    mime        text NOT NULL,
    bytes       bytea NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS admin_login_attempts (
    ip            text NOT NULL,
    attempted_at  timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS portfolio_meta (
    key    text PRIMARY KEY,
    value  text NOT NULL
  );
`;

export const INSERT_PROJECT = `
  INSERT INTO projects (id, name, label, categories, summary, description, note, technologies,
                        features, image_url, image_alt, demo_url, github_url, featured, sections, position)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
`;

export const projectValues = (project) => [
  project.name,
  project.label,
  project.categories,
  project.summary,
  project.description,
  project.note,
  project.technologies,
  project.features,
  project.imageUrl,
  project.imageAlt,
  project.demoUrl,
  project.githubUrl,
  project.featured,
  JSON.stringify(project.sections ?? []),
];

export const UPDATE_PROJECT = `
  UPDATE projects SET
    name = $2, label = $3, categories = $4, summary = $5, description = $6, note = $7,
    technologies = $8, features = $9, image_url = $10, image_alt = $11, demo_url = $12,
    github_url = $13, featured = $14, sections = $15, updated_at = now()
  WHERE id = $1
`;

async function runTransaction(work) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Brings the ParkEase case study to databases created before it was written.
 * Runs once, and skips the project if it has already been edited in the admin screen.
 */
async function addParkEaseCaseStudy(client) {
  const added = await client.query(
    "INSERT INTO portfolio_meta (key, value) VALUES ('parkease-case-study', now()::text) ON CONFLICT DO NOTHING"
  );
  if (added.rowCount === 0) return;
  await client.query(`${UPDATE_PROJECT} AND updated_at = created_at`, [PARKEASE.id, ...projectValues(PARKEASE)]);
}

/**
 * Creates the tables on first use and adds the starting projects once.
 * The "seeded" flag means deleted projects stay deleted, even if every project is removed.
 */
function ensureReady() {
  shared.ready ??= runTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(90620244)');
    await client.query(SCHEMA);
    const seeded = await client.query("SELECT 1 FROM portfolio_meta WHERE key = 'seeded'");
    if (seeded.rowCount === 0) {
      for (const [position, project] of SEED_PROJECTS.entries()) {
        await client.query(INSERT_PROJECT, [project.id, ...projectValues(project), position]);
      }
      await client.query("INSERT INTO portfolio_meta (key, value) VALUES ('seeded', now()::text)");
    }
    await addParkEaseCaseStudy(client);
  }).catch((error) => {
    shared.ready = null;
    throw error;
  });
  return shared.ready;
}

export async function query(sql, params) {
  await ensureReady();
  return getPool().query(sql, params);
}

export async function transaction(work) {
  await ensureReady();
  return runTransaction(work);
}
