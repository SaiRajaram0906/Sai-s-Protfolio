'use client';

import { useCallback, useEffect, useState } from 'react';
import styles from '../../styles/admin.module.css';
import { CATEGORIES } from '../../lib/projectSchema';
import { ProjectPreview } from '../ProjectCard';
import ProjectForm from './ProjectForm';

async function request(path, { method = 'GET', body } = {}) {
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      headers: body && !isFile ? { 'Content-Type': 'application/json' } : undefined,
      body: body && !isFile ? JSON.stringify(body) : body,
    });
  } catch {
    throw new Error('The server could not be reached. Check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong. Try again.');
    throw Object.assign(error, { status: response.status, fields: data.errors });
  }
  return data;
}

function SignIn({ setupProblem, expired, onSignedIn }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('session', { method: 'POST', body: { password } });
      setPassword('');
      await onSignedIn();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.signIn} onSubmit={submit}>
      <h1 className={styles.title}>Manage projects</h1>
      {setupProblem ? (
        <p className={styles.error} role="alert">
          Admin mode is not set up yet. {setupProblem} The README explains each step.
        </p>
      ) : (
        <>
          {expired && <p className={styles.hint}>Your session has ended. Sign in to continue; your edits are still here.</p>}
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </>
      )}
    </form>
  );
}

function ProjectList({ projects, busy, onEdit, onMove, onDelete }) {
  const leadId = projects.find((project) => project.featured)?.id;

  return (
    <ol className={styles.list}>
      {projects.map((project, index) => (
        <li key={project.id} className={styles.item}>
          <div className={styles.move}>
            <button
              type="button"
              aria-label={`Move ${project.name} up`}
              disabled={busy || index === 0}
              onClick={() => onMove(index, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={`Move ${project.name} down`}
              disabled={busy || index === projects.length - 1}
              onClick={() => onMove(index, 1)}
            >
              ↓
            </button>
          </div>

          <div className={styles.thumb}>
            <ProjectPreview project={project} />
          </div>

          <div className={styles.itemText}>
            <h2 className={styles.itemName}>{project.name}</h2>
            <p className={styles.itemMeta}>
              {CATEGORIES.filter(({ id }) => project.categories.includes(id))
                .map(({ label }) => label)
                .join(', ')}
            </p>
            <p className={styles.itemMeta}>
              {project.id === leadId ? 'Large card' : project.featured ? 'Featured card' : 'More projects list'}
              {!project.demoUrl && ' · No live demo link'}
              {!project.githubUrl && ' · No GitHub link'}
            </p>
          </div>

          <div className={styles.itemActions}>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => onEdit(project)}>
              Edit<span className={styles.srOnly}> {project.name}</span>
            </button>
            <button type="button" className={styles.danger} disabled={busy} onClick={() => onDelete(project)}>
              Delete<span className={styles.srOnly}> {project.name}</span>
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AdminPanel({ onProjectsChange, onClose }) {
  const [session, setSession] = useState({ status: 'loading' });
  const [projects, setProjects] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const applyProjects = useCallback(
    (next) => {
      setProjects(next);
      onProjectsChange(next);
    },
    [onProjectsChange]
  );

  const load = useCallback(async () => {
    applyProjects((await request('projects')).projects);
    setSession({ status: 'signedIn' });
  }, [applyProjects]);

  useEffect(() => {
    request('session')
      .then((data) => (data.signedIn ? load() : setSession({ status: 'signedOut', ...data })))
      .catch((error) => {
        setSession({ status: 'signedOut' });
        setMessage({ type: 'error', text: error.message });
      });
  }, [load]);

  /** Sends a change. If the session has ended, shows the sign-in form without losing the edit. */
  const send = useCallback(async (path, options) => {
    try {
      return await request(path, options);
    } catch (error) {
      if (error.status === 401) setSession({ status: 'signedOut', expired: true });
      throw error;
    }
  }, []);

  const run = async (path, options, success) => {
    setBusy(true);
    setMessage(null);
    try {
      applyProjects((await send(path, options)).projects);
      setMessage({ type: 'success', text: success });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const move = (index, step) => {
    const ids = projects.map((project) => project.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    run('projects/order', { method: 'PUT', body: { ids } }, 'Order saved. The site is updated.');
  };

  const remove = (project) => {
    if (!window.confirm(`Delete ${project.name}? This cannot be undone.`)) return;
    run(`projects/${project.id}`, { method: 'DELETE' }, `${project.name} deleted. The site is updated.`);
  };

  const save = async (values) => {
    const data = await send(editing.id ? `projects/${editing.id}` : 'projects', {
      method: editing.id ? 'PUT' : 'POST',
      body: values,
    });
    applyProjects(data.projects);
    setEditing(null);
    setMessage({ type: 'success', text: `${values.name} saved. The site is updated.` });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openForm = (project) => {
    setMessage(null);
    setEditing(project);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const signOut = async () => {
    await request('session', { method: 'DELETE' }).catch(() => {});
    setEditing(null);
    setMessage(null);
    setSession({ status: 'signedOut' });
  };

  const signedIn = session.status === 'signedIn';

  return (
    <div className={styles.admin}>
      <header className={styles.bar}>
        <p className={styles.barTitle}>Portfolio admin</p>
        <div className={styles.barActions}>
          {signedIn && (
            <button type="button" className={styles.quiet} onClick={signOut}>
              Sign out
            </button>
          )}
          {!editing && (
            <button type="button" className={styles.secondary} onClick={onClose}>
              View site
            </button>
          )}
        </div>
      </header>

      {session.status === 'loading' && <p className={styles.loading}>Loading…</p>}

      {session.status === 'signedOut' && (
        <SignIn setupProblem={session.setupProblem} expired={session.expired && editing} onSignedIn={load} />
      )}

      {projects && (
        <main className={styles.content} hidden={!signedIn}>
          <div aria-live="polite">
            {message && (
              <p className={message.type === 'error' ? styles.error : styles.success}>{message.text}</p>
            )}
          </div>

          {editing ? (
            <ProjectForm
              key={editing.id ?? 'new'}
              initial={editing}
              onSave={save}
              onCancel={() => setEditing(null)}
              onUpload={async (blob) => (await send('images', { method: 'POST', body: blob })).imageUrl}
            />
          ) : (
            <>
              <div className={styles.heading}>
                <div>
                  <h1 className={styles.title}>Projects</h1>
                  <p className={styles.hint}>
                    The order here is the order on the site. The first featured project gets the large card.
                  </p>
                </div>
                <button type="button" className={styles.primary} onClick={() => openForm({})}>
                  Add project
                </button>
              </div>
              {projects.length > 0 ? (
                <ProjectList projects={projects} busy={busy} onEdit={openForm} onMove={move} onDelete={remove} />
              ) : (
                <p className={styles.hint}>There are no projects yet. Add one to show it on the site.</p>
              )}
            </>
          )}
        </main>
      )}
    </div>
  );
}
