import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute, jsonError } from '../../../../../lib/adminAuth';
import { validateProject } from '../../../../../lib/projectSchema';
import { deleteProject, listProjects, updateProject } from '../../../../../lib/projectStore';

const notFound = () => jsonError(404, 'This project no longer exists. Reload the page.');

export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { project, errors } = validateProject(await request.json().catch(() => null));
  if (Object.keys(errors).length > 0) return jsonError(400, 'Check the highlighted fields.', { errors });
  if (!(await updateProject(id, project))) return notFound();

  revalidatePath('/');
  return NextResponse.json({ id, projects: await listProjects() });
});

export const DELETE = adminRoute(async (_request, { params }) => {
  const { id } = await params;
  if (!(await deleteProject(id))) return notFound();

  revalidatePath('/');
  return NextResponse.json({ projects: await listProjects() });
});
