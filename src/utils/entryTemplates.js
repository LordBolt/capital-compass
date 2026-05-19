const STORAGE_KEY = 'cc-entry-templates';
const MAX_TEMPLATES = 12;

export function loadEntryTemplates() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveEntryTemplates(list) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_TEMPLATES)));
}

export function upsertEntryTemplate(template) {
  const list = loadEntryTemplates();
  const idx = list.findIndex((t) => t.id === template.id);
  const next = { ...template, id: template.id || `tpl-${Date.now()}` };
  if (idx >= 0) list[idx] = next;
  else list.unshift(next);
  saveEntryTemplates(list);
  return next;
}

export function removeEntryTemplate(id) {
  saveEntryTemplates(loadEntryTemplates().filter((t) => t.id !== id));
}
