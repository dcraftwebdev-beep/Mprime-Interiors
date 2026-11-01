// One list for the whole site: projects first, then the eight process steps.
// The engine builds its 3D card list once, from this array, so every page must embed the same one.
// `project.group` says which page a card belongs to ('projects' or 'process'); the engine patch in
// scripts/patch-engine.mjs shows only the group of the current URL and swaps groups when you move between lists.
import { PROJECTS, projectsScript } from './projects.mjs';
import { processItems } from './process.mjs';

/** index of the first process step inside the engine's list */
export const PROCESS_OFFSET = PROJECTS.length;

export function allProjectsScript() {
  const items = JSON.parse(projectsScript().replace(/^\s*projects = /, ''));
  items.forEach((i) => { i.project.group = 'projects'; });
  return '\nprojects = ' + JSON.stringify([...items, ...processItems()]) + '\n';
}
