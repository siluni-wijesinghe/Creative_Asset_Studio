import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { API_URL } from "../utils/config";
import { deleteProject, listProjects, renameProject } from "../utils/projectApi";

const SECONDARY_BUTTON =
  "cursor-pointer rounded-full border border-white/20 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";
const PRIMARY_BUTTON =
  "cursor-pointer rounded-full bg-clay px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40";

function relativeTime(value) {
  const updatedAt = new Date(value).getTime();
  if (!Number.isFinite(updatedAt)) {
    return "an unknown time";
  }

  const seconds = Math.round((updatedAt - Date.now()) / 1000);
  const units = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
    ["second", 1],
  ];
  const [unit, unitSeconds] = units.find(([, size]) => Math.abs(seconds) >= size) ?? units.at(-1);
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
    Math.round(seconds / unitSeconds),
    unit,
  );
}

function ProjectThumbnail({ project }) {
  const [failed, setFailed] = useState(false);
  const showImage = project.has_source_image && !failed;

  return (
    <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-white/10">
      {showImage ? (
        <img
          src={`${API_URL}/api/projects/${encodeURIComponent(project.id)}/source-image?w=160`}
          alt=""
          loading="lazy"
          width="64"
          height="64"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="size-full bg-white/10" aria-hidden="true" />
      )}
    </div>
  );
}

function ProjectsPanel({
  open,
  onClose,
  currentProjectId,
  saveStatus,
  onOpenProject,
  onNewProject,
  onCurrentDeleted,
}) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [renameError, setRenameError] = useState("");
  const [savingRenameId, setSavingRenameId] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [openingProjectId, setOpeningProjectId] = useState(null);
  const [waitingForSaveId, setWaitingForSaveId] = useState(null);
  const [actionError, setActionError] = useState("");
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const loadRequestRef = useRef(0);
  const openActionRef = useRef(0);
  const saveStatusRef = useRef(saveStatus);
  useLayoutEffect(() => {
    saveStatusRef.current = saveStatus;
  }, [saveStatus]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const requestId = ++loadRequestRef.current;
    Promise.resolve().then(() => {
      if (requestId === loadRequestRef.current) {
        setLoading(true);
        setLoadError("");
      }
    });
    listProjects()
      .then((items) => {
        if (requestId === loadRequestRef.current) {
          setProjects(Array.isArray(items) ? items : []);
        }
      })
      .catch((error) => {
        if (requestId === loadRequestRef.current) {
          setLoadError(error.message || "Could not load projects.");
        }
      })
      .finally(() => {
        if (requestId === loadRequestRef.current) {
          setLoading(false);
        }
      });

    return () => {
      loadRequestRef.current += 1;
    };
  }, [open, reloadCount]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [open]);

  function closePanel() {
    openActionRef.current += 1;
    setOpeningProjectId(null);
    setWaitingForSaveId(null);
    onClose();
  }

  function handleDialogKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key !== "Tab") {
      return;
    }

    const focusable = [
      ...dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => !element.hasAttribute("hidden"));
    if (focusable.length === 0) {
      event.preventDefault();
      dialogRef.current.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function beginRename(project) {
    setEditingId(project.id);
    setEditName(project.name || "");
    setRenameError("");
    setDeleteConfirmId(null);
  }

  function cancelRename() {
    setEditingId(null);
    setEditName("");
    setRenameError("");
  }

  async function saveRename(projectId) {
    const trimmedName = editName.trim();
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      setRenameError("Name must be 1 to 120 characters.");
      return;
    }

    setRenameError("");
    setSavingRenameId(projectId);
    try {
      const updatedProject = await renameProject(projectId, trimmedName);
      setProjects((current) =>
        current.map((project) =>
          project.id === projectId
            ? { ...project, name: updatedProject?.name || trimmedName }
            : project,
        ),
      );
      cancelRename();
    } catch (error) {
      setRenameError(error.message || "Could not rename project.");
    } finally {
      setSavingRenameId(null);
    }
  }

  async function confirmDelete(projectId) {
    setDeletingId(projectId);
    setActionError("");
    try {
      await deleteProject(projectId);
      setProjects((current) => current.filter((project) => project.id !== projectId));
      setDeleteConfirmId(null);
      if (projectId === currentProjectId) {
        onCurrentDeleted();
      }
    } catch (error) {
      setActionError(error.message || "Could not delete project.");
    } finally {
      setDeletingId(null);
    }
  }

  async function openProject(projectId) {
    if (projectId === currentProjectId) {
      closePanel();
      return;
    }

    const actionId = ++openActionRef.current;
    setOpeningProjectId(projectId);
    setActionError("");
    try {
      if (saveStatusRef.current === "saving") {
        setWaitingForSaveId(projectId);
        const deadline = Date.now() + 10_000;
        while (saveStatusRef.current === "saving" && Date.now() < deadline) {
          await new Promise((resolve) =>
            setTimeout(resolve, Math.min(100, deadline - Date.now())),
          );
          if (actionId !== openActionRef.current) {
            return;
          }
        }
        setWaitingForSaveId(null);
      }

      if (actionId !== openActionRef.current) {
        return;
      }
      await onOpenProject(projectId);
      if (actionId === openActionRef.current) {
        closePanel();
      }
    } catch (error) {
      if (actionId === openActionRef.current) {
        setActionError(error.message || "Could not open project.");
      }
    } finally {
      if (actionId === openActionRef.current) {
        setOpeningProjectId(null);
        setWaitingForSaveId(null);
      }
    }
  }

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closePanel();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="projects-panel-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
        className="grain relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-[#141416] p-5 text-stone-300 shadow-2xl sm:p-7"
      >
        <header className="mb-5 flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-400">
              Saved work
            </p>
            <h2
              id="projects-panel-title"
              className="mt-2 font-display text-3xl leading-none text-white sm:text-4xl"
            >
              Your projects
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closePanel}
            aria-label="Close projects"
            className={SECONDARY_BUTTON}
          >
            Close
          </button>
        </header>

        <div className="mb-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              onNewProject();
              closePanel();
            }}
            className={PRIMARY_BUTTON}
          >
            New project
          </button>
        </div>

        {actionError && (
          <p role="alert" className="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {actionError}
          </p>
        )}

        {loading ? (
          <p aria-live="polite" className="py-8 text-center text-sm text-stone-400">
            Loading projects...
          </p>
        ) : loadError ? (
          <div className="py-6 text-center">
            <p role="alert" className="mb-3 text-sm text-red-300">{loadError}</p>
            <button type="button" onClick={() => setReloadCount((count) => count + 1)} className={SECONDARY_BUTTON}>
              Retry
            </button>
          </div>
        ) : projects.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-400">
            No saved projects yet. Upload a photo to start.
          </p>
        ) : (
          <ul className="space-y-3">
            {projects.map((project) => (
              <li
                key={project.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-3 sm:p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <ProjectThumbnail project={project} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-white">{project.name}</p>
                      {project.id === currentProjectId && (
                        <span className="rounded-full bg-sage/20 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sage">
                          Open now
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-400">
                      Updated {relativeTime(project.updated_at)}
                    </p>
                    <p className="mt-1 text-xs text-stone-400">
                      {project.approved_content_count ?? 0} texts approved · {project.generated_files_count ?? 0} files
                    </p>
                  </div>
                  {editingId === project.id ? (
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <input
                        autoFocus
                        value={editName}
                        maxLength={120}
                        aria-label={`Rename ${project.name}`}
                        aria-invalid={Boolean(renameError)}
                        onChange={(event) => {
                          setEditName(event.target.value);
                          setRenameError("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            saveRename(project.id);
                          } else if (event.key === "Escape") {
                            event.stopPropagation();
                            cancelRename();
                          }
                        }}
                        className="min-w-0 rounded-lg border border-white/20 bg-ink px-3 py-2 text-sm text-white outline-none focus:border-clay"
                      />
                      <button
                        type="button"
                        disabled={savingRenameId === project.id}
                        onClick={() => saveRename(project.id)}
                        className={PRIMARY_BUTTON}
                      >
                        Save
                      </button>
                      <button type="button" onClick={cancelRename} className={SECONDARY_BUTTON}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button
                        type="button"
                        disabled={openingProjectId !== null || deletingId === project.id}
                        onClick={() => openProject(project.id)}
                        className={PRIMARY_BUTTON}
                      >
                        {waitingForSaveId === project.id
                          ? "Finishing the save..."
                          : openingProjectId === project.id
                            ? "Opening..."
                            : "Open"}
                      </button>
                      <button
                        type="button"
                        disabled={openingProjectId !== null || deletingId !== null}
                        onClick={() => beginRename(project)}
                        className={SECONDARY_BUTTON}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        disabled={openingProjectId !== null || deletingId !== null}
                        onClick={() => {
                          setDeleteConfirmId(project.id);
                          setEditingId(null);
                          setActionError("");
                        }}
                        className={SECONDARY_BUTTON}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {editingId === project.id && renameError && (
                  <p role="alert" className="mt-2 text-xs text-red-300">{renameError}</p>
                )}
                {deleteConfirmId === project.id && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
                    <p className="text-sm text-stone-300">
                      Delete this project? This removes its photo and texts.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        className={SECONDARY_BUTTON}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === project.id}
                        onClick={() => confirmDelete(project.id)}
                        className="cursor-pointer rounded-full border border-red-300/40 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-red-300 transition-colors hover:bg-red-300/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ProjectsPanel;
