const STORAGE_KEY = "cas:lastProjectId";

export function getLastProjectId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setLastProjectId(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage may be unavailable; continue without remembering the project.
  }
}

export function clearLastProjectId() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable; continue without remembering the project.
  }
}
