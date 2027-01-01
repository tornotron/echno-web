/** Where the browser keeps the project a person last worked in. */
const LAST_PROJECT_KEY = 'echno:last-project';

interface ProjectOption {
  id: number;
  /** The project's stage; `open` means work is under way. */
  status?: string;
}

/** A project id from a URL or from storage, or nothing when it is not one. */
export function parseProjectId(
  raw: string | null | undefined
): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

/**
 * The project a page opens on: the one in the URL, then the one last worked
 * in, then the first with work under way, then the first. Only a project the
 * person can open is ever returned, so an old link or a stored id from
 * another organisation falls through to the next choice.
 */
export function pickDefaultProject(
  projects: readonly ProjectOption[],
  choices: { fromUrl?: number; lastUsed?: number } = {}
): number | undefined {
  const canOpen = (id: number | undefined) =>
    id !== undefined && projects.some((project) => project.id === id);
  if (canOpen(choices.fromUrl)) return choices.fromUrl;
  if (canOpen(choices.lastUsed)) return choices.lastUsed;
  return (projects.find((project) => project.status === 'open') ?? projects[0])
    ?.id;
}

/** The stored project, or nothing when storage is blocked or empty. */
export function readLastProject(): number | undefined {
  try {
    return parseProjectId(globalThis.localStorage?.getItem(LAST_PROJECT_KEY));
  } catch {
    return undefined;
  }
}

/** Remembers the project; a browser that refuses storage simply forgets. */
export function rememberLastProject(id: number): void {
  try {
    globalThis.localStorage?.setItem(LAST_PROJECT_KEY, String(id));
  } catch {
    // Remembering is a convenience: the page works without it.
  }
}
