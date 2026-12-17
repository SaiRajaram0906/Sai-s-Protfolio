import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute, jsonError } from '../../../../lib/adminAuth';
import { validateProject } from '../../../../lib/projectSchema';
import { createProject, listProjects } from '../../../../lib/projectStore';

export const GET = adminRoute(async () => NextResponse.json({ projects: await listProjects() }));

export const POST = adminRoute(async (request) => {
  const { project, errors } = validateProject(await request.json().catch(() => null));
  if (Object.keys(errors).length > 0) return jsonError(400, 'Check the highlighted fields.', { errors });

  const id = await createProject(project);
  revalidatePath('/');
  return NextResponse.json({ id, projects: await listProjects() }, { status: 201 });
});
