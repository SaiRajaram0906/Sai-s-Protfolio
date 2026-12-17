'use client';

import { useEffect, useRef, useState } from 'react';
import styles from '../../styles/admin.module.css';
import { CATEGORIES, EMPTY_PROJECT, LIMITS, validateProject } from '../../lib/projectSchema';
import ProjectCard from '../ProjectCard';

const MAX_IMAGE_WIDTH = 1600;

/** Shrinks a chosen image in the browser, so uploads stay small and pages load quickly. */
async function prepareImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This file could not be read as an image. Use a PNG, JPEG or WebP file.');
  }
  const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  // Browsers that cannot write WebP return a PNG, which JPEG beats on size.
  return webp?.type === 'image/webp' ? webp : encode('image/jpeg');
}

function Field({ label, hint, error, name, children }) {
  return (
    <div className={styles.field} data-invalid={error ? '' : undefined}>
      <label className={styles.fieldLabel} htmlFor={`project-${name}`}>
        {label}
      </label>
      {children({
        id: `project-${name}`,
        name,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? `project-${name}-help` : undefined,
      })}
      {(error || hint) && (
        <p id={`project-${name}-help`} className={error ? styles.fieldError : styles.hint}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export default function ProjectForm({ initial, onSave, onCancel, onUpload }) {
  const formRef = useRef(null);
  const [values, setValues] = useState({ ...EMPTY_PROJECT, ...initial });
  const [featuresText, setFeaturesText] = useState((initial.features ?? []).join('\n'));
  const [techInput, setTechInput] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (name, value) => {
    setDirty(true);
    setFormError('');
    setValues((current) => ({ ...current, [name]: value }));
    setErrors(({ [name]: _cleared, ...rest }) => rest);
  };

  const input = (name) => ({
    value: values[name],
    onChange: (event) => set(name, event.target.value),
  });

  const updateSection = (index, change) =>
    set('sections', values.sections.map((section, other) => (other === index ? { ...section, ...change } : section)));

  const moveSectionUp = (index) => {
    const sections = [...values.sections];
    [sections[index - 1], sections[index]] = [sections[index], sections[index - 1]];
    set('sections', sections);
  };

  const withPendingTechnologies = (text) => {
    const known = new Set(values.technologies.map((item) => item.toLowerCase()));
    const added = text
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item && !known.has(item.toLowerCase()) && known.add(item.toLowerCase()));
    return [...values.technologies, ...added];
  };

  const addTechnologies = () => {
    if (techInput.trim()) set('technologies', withPendingTechnologies(techInput));
    setTechInput('');
  };

  const chooseImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      set('imageUrl', await onUpload(await prepareImage(file)));
    } catch (error) {
      setErrors((current) => ({ ...current, imageUrl: error.message }));
    } finally {
      setUploading(false);
    }
  };

  const showErrors = (fields, text) => {
    setErrors(fields);
    setFormError(text);
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector('[data-invalid]');
      first?.scrollIntoView({ block: 'center', behavior: 'instant' });
      first?.querySelector('input, textarea, button')?.focus({ preventScroll: true });
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    // Text still in the technology box counts, so it is not lost on save.
    const candidate = { ...values, technologies: withPendingTechnologies(techInput) };
    const { project, errors: found } = validateProject(candidate);
    if (Object.keys(found).length > 0) {
      showErrors(found, 'Check the highlighted fields.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await onSave(project);
    } catch (error) {
      showErrors(error.fields ?? {}, error.message);
      setSaving(false);
    }
  };

  const cancel = () => {
    if (!dirty || window.confirm('Leave without saving your changes?')) onCancel();
  };

  const toggleCategory = (id) =>
    set(
      'categories',
      values.categories.includes(id)
        ? values.categories.filter((item) => item !== id)
        : [...values.categories, id]
    );

  return (
    <div className={styles.editor}>
      <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
        <h1 className={styles.title}>{initial.id ? `Edit ${initial.name}` : 'Add project'}</h1>

        <Field label="Project name" name="name" error={errors.name}>
          {(props) => <input type="text" maxLength={LIMITS.name} {...props} {...input('name')} />}
        </Field>

        <fieldset className={styles.field} data-invalid={errors.categories ? '' : undefined}>
          <legend className={styles.fieldLabel}>Categories</legend>
          <div className={styles.checks}>
            {CATEGORIES.map(({ id, label }) => (
              <label key={id} className={styles.check}>
                <input
                  type="checkbox"
                  checked={values.categories.includes(id)}
                  onChange={() => toggleCategory(id)}
                />
                {label}
              </label>
            ))}
          </div>
          <p className={errors.categories ? styles.fieldError : styles.hint}>
            {errors.categories || 'These decide which filters show the project.'}
          </p>
        </fieldset>

        <Field
          label="Category text"
          name="label"
          hint="Optional. Shown above the name, such as Cricket Analytics · Data Science."
          error={errors.label}
        >
          {(props) => <input type="text" maxLength={LIMITS.label} {...props} {...input('label')} />}
        </Field>

        <Field
          label="Short description"
          name="summary"
          hint="Shown on the card. Say what problem the project solves."
          error={errors.summary}
        >
          {(props) => <textarea rows={3} maxLength={LIMITS.summary} {...props} {...input('summary')} />}
        </Field>

        <Field
          label="Full description"
          name="description"
          hint="Shown in the details view. Leave an empty line between paragraphs."
          error={errors.description}
        >
          {(props) => <textarea rows={8} maxLength={LIMITS.description} {...props} {...input('description')} />}
        </Field>

        <Field
          label="Key features"
          name="features"
          hint="One per line. The first four appear on the card, or six on the large card."
          error={errors.features}
        >
          {(props) => (
            <textarea
              rows={6}
              {...props}
              value={featuresText}
              onChange={(event) => {
                setFeaturesText(event.target.value);
                set('features', event.target.value.split('\n').map((line) => line.trim()).filter(Boolean));
              }}
            />
          )}
        </Field>

        <fieldset className={styles.field} data-invalid={errors.sections ? '' : undefined}>
          <legend className={styles.fieldLabel}>Case study sections</legend>
          <p className={errors.sections ? styles.fieldError : styles.hint}>
            {errors.sections ||
              'Optional. Shown in the details view, such as My contribution or Future improvements. Start a line with "- " for a bullet, and leave an empty line between paragraphs.'}
          </p>
          {values.sections.map((section, index) => (
            <div key={index} className={styles.section}>
              <input
                type="text"
                aria-label={`Section ${index + 1} heading`}
                placeholder="Heading"
                maxLength={LIMITS.sectionTitle}
                value={section.title}
                onChange={(event) => updateSection(index, { title: event.target.value })}
              />
              <textarea
                rows={5}
                aria-label={`Section ${index + 1} text`}
                placeholder="Text"
                maxLength={LIMITS.sectionBody}
                value={section.body}
                onChange={(event) => updateSection(index, { body: event.target.value })}
              />
              <div className={styles.inline}>
                <button
                  type="button"
                  className={styles.quiet}
                  disabled={index === 0}
                  onClick={() => moveSectionUp(index)}
                >
                  Move up<span className={styles.srOnly}> section {index + 1}</span>
                </button>
                <button
                  type="button"
                  className={styles.quiet}
                  onClick={() => set('sections', values.sections.filter((_, other) => other !== index))}
                >
                  Remove<span className={styles.srOnly}> section {index + 1}</span>
                </button>
              </div>
            </div>
          ))}
          {values.sections.length < LIMITS.sections && (
            <div>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => set('sections', [...values.sections, { title: '', body: '' }])}
              >
                Add section
              </button>
            </div>
          )}
        </fieldset>

        <Field
          label="Technologies"
          name="technologies"
          hint="Press Enter to add one, or separate several with commas."
          error={errors.technologies}
        >
          {(props) => (
            <>
              {values.technologies.length > 0 && (
                <ul className={styles.tags}>
                  {values.technologies.map((item) => (
                    <li key={item}>
                      {item}
                      <button
                        type="button"
                        aria-label={`Remove ${item}`}
                        onClick={() => set('technologies', values.technologies.filter((other) => other !== item))}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.inline}>
                <input
                  type="text"
                  {...props}
                  value={techInput}
                  onChange={(event) => setTechInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    addTechnologies();
                  }}
                />
                <button type="button" className={styles.secondary} onClick={addTechnologies}>
                  Add
                </button>
              </div>
            </>
          )}
        </Field>

        <Field
          label="Project image"
          name="imageUrl"
          hint="PNG, JPEG or WebP. A wide screenshot works best. Large files are resized for you."
          error={errors.imageUrl}
        >
          {(props) => (
            <div className={styles.inline}>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploading}
                onChange={chooseImage}
                {...props}
              />
              {uploading && <span className={styles.hint}>Uploading…</span>}
              {values.imageUrl && !uploading && (
                <button type="button" className={styles.quiet} onClick={() => set('imageUrl', '')}>
                  Remove image
                </button>
              )}
            </div>
          )}
        </Field>

        {values.imageUrl && (
          <Field
            label="Image description"
            name="imageAlt"
            hint="Describes the image for people using a screen reader."
            error={errors.imageAlt}
          >
            {(props) => <input type="text" maxLength={LIMITS.imageAlt} {...props} {...input('imageAlt')} />}
          </Field>
        )}

        <Field label="Live demo URL" name="demoUrl" hint="Optional. The button is hidden when this is empty." error={errors.demoUrl}>
          {(props) => <input type="url" inputMode="url" {...props} {...input('demoUrl')} />}
        </Field>

        <Field
          label="GitHub repository URL"
          name="githubUrl"
          hint="Optional. The button is hidden when this is empty."
          error={errors.githubUrl}
        >
          {(props) => <input type="url" inputMode="url" {...props} {...input('githubUrl')} />}
        </Field>

        <Field
          label="Note"
          name="note"
          hint="Optional. A disclaimer, such as Not an official product."
          error={errors.note}
        >
          {(props) => <input type="text" maxLength={LIMITS.note} {...props} {...input('note')} />}
        </Field>

        <label className={styles.check}>
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(event) => set('featured', event.target.checked)}
          />
          Featured: show as a card with its image
        </label>

        <div className={styles.formActions}>
          {formError && (
            <p className={styles.error} role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className={styles.primary} disabled={saving || uploading}>
            {saving ? 'Saving…' : 'Save project'}
          </button>
          <button type="button" className={styles.secondary} onClick={cancel} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>

      <aside className={styles.previewPane} aria-label="Card preview">
        <p className={styles.fieldLabel}>Preview</p>
        <div inert>
          <ProjectCard fadeIn={false} project={{ ...values, name: values.name || 'Project name' }} onOpen={() => {}} />
        </div>
      </aside>
    </div>
  );
}
