import { randomBytes, randomUUID } from 'node:crypto';
import { hasDatabase, INSERT_PROJECT, projectValues, query, transaction, UPDATE_PROJECT } from './db';
import { SEED_PROJECTS } from './seedProjects';

const COLUMNS = `
  id, name, label, categories, summary, description, note, technologies, features,
  image_url AS "imageUrl", image_alt AS "imageAlt", demo_url AS "demoUrl",
  github_url AS "githubUrl", featured, sections
`;

/** All projects in display order. Without a database, the bundled starting projects are used. */
export async function listProjects() {
  if (!hasDatabase) return SEED_PROJECTS;
  const { rows } = await query(`SELECT ${COLUMNS} FROM projects ORDER BY position, created_at`);
  return rows;
}

function createId(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${slug || 'project'}-${randomBytes(3).toString('hex')}`;
}

export async function createProject(project) {
  const id = createId(project.name);
  await transaction(async (client) => {
    await client.query('LOCK TABLE projects IN SHARE ROW EXCLUSIVE MODE');
    const { rows } = await client.query('SELECT COALESCE(MAX(position) + 1, 0) AS next FROM projects');
    await client.query(INSERT_PROJECT, [id, ...projectValues(project), rows[0].next]);
  });
  return id;
}

export async function updateProject(id, project) {
  const { rowCount } = await query(UPDATE_PROJECT, [id, ...projectValues(project)]);
  await removeUnusedImages();
  return rowCount > 0;
}

export async function deleteProject(id) {
  const { rowCount } = await query('DELETE FROM projects WHERE id = $1', [id]);
  await removeUnusedImages();
  return rowCount > 0;
}

/** Saves a new order. Returns false if the list no longer matches the stored projects. */
export async function reorderProjects(ids) {
  return transaction(async (client) => {
    const { rows } = await client.query('SELECT id FROM projects FOR UPDATE');
    const stored = new Set(rows.map((row) => row.id));
    const matches =
      ids.length === stored.size && new Set(ids).size === ids.length && ids.every((id) => stored.has(id));
    if (!matches) return false;
    await client.query(
      `UPDATE projects SET position = ordered.position - 1
       FROM unnest($1::text[]) WITH ORDINALITY AS ordered(id, position)
       WHERE projects.id = ordered.id`,
      [ids]
    );
    return true;
  });
}

export async function saveImage(mime, bytes) {
  const id = randomUUID();
  await query('INSERT INTO project_images (id, mime, bytes) VALUES ($1, $2, $3)', [id, mime, bytes]);
  return `/api/images/${id}`;
}

export async function getImage(id) {
  if (!hasDatabase) return null;
  const { rows } = await query('SELECT mime, bytes FROM project_images WHERE id = $1', [id]);
  return rows[0] ?? null;
}

// Recent uploads are kept, because a form that is still open may be about to use them.
async function removeUnusedImages() {
  await query(
    `DELETE FROM project_images AS image
     WHERE image.created_at < now() - interval '1 day'
       AND NOT EXISTS (
         SELECT 1 FROM projects WHERE projects.image_url = '/api/images/' || image.id::text
       )`
  );
}
