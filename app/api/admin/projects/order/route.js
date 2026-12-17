import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute, jsonError } from '../../../../../lib/adminAuth';
import { listProjects, reorderProjects } from '../../../../../lib/projectStore';

export const PUT = adminRoute(async (request) => {
  const body = await request.json().catch(() => null);
  const ids = Array.isArray(body?.ids) ? body.ids.filter((id) => typeof id === 'string') : [];
  if (!(await reorderProjects(ids))) {
    return jsonError(409, 'The project list changed. Reload the page and try again.');
  }

  revalidatePath('/');
  return NextResponse.json({ projects: await listProjects() });
});
