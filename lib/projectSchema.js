// Shared by the server (API validation) and the admin form, so both apply the same rules.

export const CATEGORIES = [
  { id: 'full-stack', label: 'Full Stack' },
  { id: 'ai-ml', label: 'AI / ML' },
  { id: 'data', label: 'Data Analytics' },
  { id: 'other', label: 'Other' },
];

const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

export const LIMITS = {
  name: 80,
  label: 100,
  summary: 320,
  description: 4000,
  note: 240,
  imageAlt: 200,
  technologies: 20,
  technology: 40,
  features: 20,
  feature: 160,
  sections: 8,
  sectionTitle: 80,
  sectionBody: 2000,
};

export const EMPTY_PROJECT = {
  name: '',
  label: '',
  categories: [],
  summary: '',
  description: '',
  note: '',
  technologies: [],
  features: [],
  sections: [],
  imageUrl: '',
  imageAlt: '',
  demoUrl: '',
  githubUrl: '',
  featured: false,
};

// Images are either bundled with the site or uploaded through the admin screen.
const IMAGE_PATH = /^\/(projects\/[a-z0-9][a-z0-9._-]*\.(webp|png|jpe?g)|api\/images\/[0-9a-f-]{36})$/i;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

function list(value, maxItems) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value
    .map(text)
    .filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxItems + 1);
}

function sectionList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((section) => ({ title: text(section?.title), body: text(section?.body) }))
    .filter((section) => section.title || section.body)
    .slice(0, LIMITS.sections + 1);
}

function parseUrl(value) {
  try {
    const url = new URL(value);
    const valid = ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.');
    return valid && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

/** Cleans raw input. Returns { project, errors }; errors is empty when the project can be saved. */
export function validateProject(input) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};

  const project = {
    name: text(source.name),
    label: text(source.label),
    categories: Array.isArray(source.categories)
      ? CATEGORY_IDS.filter((id) => source.categories.includes(id))
      : [],
    summary: text(source.summary),
    description: text(source.description),
    note: text(source.note),
    technologies: list(source.technologies, LIMITS.technologies),
    features: list(source.features, LIMITS.features),
    sections: sectionList(source.sections),
    imageUrl: text(source.imageUrl),
    imageAlt: text(source.imageAlt),
    demoUrl: text(source.demoUrl),
    githubUrl: text(source.githubUrl),
    featured: source.featured === true,
  };

  if (!project.name) errors.name = 'Enter a project name.';
  if (!project.summary) errors.summary = 'Enter a short description.';
  if (!project.description) errors.description = 'Enter a full description.';
  if (project.categories.length === 0) errors.categories = 'Choose at least one category.';
  if (project.technologies.length === 0) errors.technologies = 'Add at least one technology.';

  for (const field of ['name', 'label', 'summary', 'description', 'note', 'imageAlt']) {
    if (project[field].length > LIMITS[field]) {
      errors[field] = `Keep this under ${LIMITS[field]} characters.`;
    }
  }

  if (project.technologies.length > LIMITS.technologies) {
    errors.technologies = `Use at most ${LIMITS.technologies} technologies.`;
  } else if (project.technologies.some((item) => item.length > LIMITS.technology)) {
    errors.technologies = `Keep each technology under ${LIMITS.technology} characters.`;
  }

  if (project.features.length > LIMITS.features) {
    errors.features = `Use at most ${LIMITS.features} features.`;
  } else if (project.features.some((item) => item.length > LIMITS.feature)) {
    errors.features = `Keep each feature under ${LIMITS.feature} characters.`;
  }

  if (project.sections.length > LIMITS.sections) {
    errors.sections = `Use at most ${LIMITS.sections} sections.`;
  } else if (project.sections.some((section) => !section.title || !section.body)) {
    errors.sections = 'Give every section both a heading and text, or remove it.';
  } else if (
    project.sections.some(
      (section) => section.title.length > LIMITS.sectionTitle || section.body.length > LIMITS.sectionBody
    )
  ) {
    errors.sections = `Keep headings under ${LIMITS.sectionTitle} characters and text under ${LIMITS.sectionBody}.`;
  }

  if (project.demoUrl && !parseUrl(project.demoUrl)) {
    errors.demoUrl = 'Enter a full URL, such as https://example.com.';
  }

  if (project.githubUrl) {
    const url = parseUrl(project.githubUrl);
    if (!url || !['github.com', 'www.github.com'].includes(url.hostname)) {
      errors.githubUrl = 'Enter a full GitHub URL, such as https://github.com/user/repo.';
    }
  }

  if (project.imageUrl && !IMAGE_PATH.test(project.imageUrl)) {
    errors.imageUrl = 'Upload an image instead of linking to one.';
  }

  return { project, errors };
}
