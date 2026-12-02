import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_AI } from "../utils/aiState";
import { createProject, saveAiState, uploadSourceImage } from "../utils/projectApi";

const RETRY_DELAYS = [2000, 5000, 10000];

function isDeepEqual(left, right) {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every(
      (key) => Object.prototype.hasOwnProperty.call(right, key) && isDeepEqual(left[key], right[key])
    )
  );
}

function fileProjectName(file) {
  const extensionIndex = file.name.lastIndexOf(".");
  const name = (extensionIndex > 0 ? file.name.slice(0, extensionIndex) : file.name).trim();
  return name.slice(0, 120).trim();
}

function clearTimer(timerRef) {
  if (timerRef.current !== null) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

function cancelRetry(timerRef, resolverRef) {
  clearTimer(timerRef);
  if (resolverRef.current) {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    resolve();
  }
}

function waitForRetry(delay, timerRef, resolverRef) {
  return new Promise((resolve) => {
    resolverRef.current = resolve;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      resolverRef.current = null;
      resolve();
    }, delay);
  });
}

export default function useProjectAutosave({ file, ai, resetCount }) {
  const [project, setProject] = useState(null);
  const [statusRecord, setStatusRecord] = useState(null);
  const projectId =
    project && project.file === file && project.resetCount === resetCount ? project.id : null;
  const saveStatus =
    statusRecord && statusRecord.file === file && statusRecord.resetCount === resetCount
      ? statusRecord.status
      : "idle";
  const mountedRef = useRef(false);
  const projectIdRef = useRef(null);
  const projectRequestRef = useRef(0);
  const saveVersionRef = useRef(0);
  const lastResetCountRef = useRef(resetCount);
  const resetCountRef = useRef(resetCount);
  const debounceTimerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const retryResolverRef = useRef(null);
  const saveInFlightRef = useRef(false);
  const queuedSaveRef = useRef(null);
  const lastSavedRef = useRef(null);

  const setStatus = useCallback((status, targetFile, targetResetCount) => {
    setStatusRecord({ status, file: targetFile, resetCount: targetResetCount });
  }, []);

  function invalidateProject() {
    projectRequestRef.current += 1;
    saveVersionRef.current += 1;
    projectIdRef.current = null;
    queuedSaveRef.current = null;
    lastSavedRef.current = null;
    clearTimer(debounceTimerRef);
    cancelRetry(retryTimerRef, retryResolverRef);
  }

  const runSave = useCallback(async (task) => {
    if (saveInFlightRef.current) {
      queuedSaveRef.current = task;
      return;
    }

    saveInFlightRef.current = true;
    try {
      let attempt = 0;
      while (
        mountedRef.current &&
        task.projectId === projectIdRef.current &&
        task.version === saveVersionRef.current
      ) {
        setStatus("saving", task.file, task.resetCount);
        try {
          await saveAiState(task.projectId, task.ai);
          if (task.projectId === projectIdRef.current) {
            lastSavedRef.current = task.serialized;
          }
          if (
            mountedRef.current &&
            task.projectId === projectIdRef.current &&
            task.version === saveVersionRef.current
          ) {
            setStatus("saved", task.file, task.resetCount);
          }
          break;
        } catch {
          if (
            !mountedRef.current ||
            task.projectId !== projectIdRef.current ||
            task.version !== saveVersionRef.current
          ) {
            break;
          }

          setStatus("error", task.file, task.resetCount);
          if (attempt >= RETRY_DELAYS.length) break;
          await waitForRetry(RETRY_DELAYS[attempt], retryTimerRef, retryResolverRef);
          attempt += 1;
        }
      }
    } finally {
      saveInFlightRef.current = false;
      const queued = queuedSaveRef.current;
      queuedSaveRef.current = null;
      if (
        queued &&
        mountedRef.current &&
        queued.projectId === projectIdRef.current &&
        queued.version === saveVersionRef.current
      ) {
        runSave(queued);
      }
    }
  }, [setStatus]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      projectRequestRef.current += 1;
      saveVersionRef.current += 1;
      queuedSaveRef.current = null;
      clearTimer(debounceTimerRef);
      cancelRetry(retryTimerRef, retryResolverRef);
    };
  }, []);

  useEffect(() => {
    const requestId = ++projectRequestRef.current;
    const projectResetCount = resetCountRef.current;
    saveVersionRef.current += 1;
    projectIdRef.current = null;
    queuedSaveRef.current = null;
    lastSavedRef.current = null;
    clearTimer(debounceTimerRef);
    cancelRetry(retryTimerRef, retryResolverRef);
    if (!file) {
      return;
    }
    setStatus("saving", file, projectResetCount);

    async function initializeProject() {
      try {
        let project;
        try {
          project = await createProject(fileProjectName(file));
        } catch (error) {
          throw error;
        }
        if (!mountedRef.current || requestId !== projectRequestRef.current) return;
        try {
          await uploadSourceImage(project.id, file);
        } catch (error) {
          throw error;
        }
        if (!mountedRef.current || requestId !== projectRequestRef.current) return;
        projectIdRef.current = project.id;
        lastSavedRef.current = null;
        setProject({ id: project.id, file, resetCount: projectResetCount });
        setStatus("saved", file, projectResetCount);
      } catch {
        if (mountedRef.current && requestId === projectRequestRef.current) {
          setStatus("error", file, projectResetCount);
        }
      }
    }
    initializeProject();
  }, [file, setStatus]);

  useEffect(() => {
    if (lastResetCountRef.current === resetCount) return;
    lastResetCountRef.current = resetCount;
    resetCountRef.current = resetCount;
    invalidateProject();
  }, [resetCount]);

  useEffect(() => {
    const version = ++saveVersionRef.current;
    clearTimer(debounceTimerRef);
    cancelRetry(retryTimerRef, retryResolverRef);

    if (!projectId || isDeepEqual(ai, EMPTY_AI)) return;

    const serialized = JSON.stringify(ai);
    if (serialized === lastSavedRef.current) return;

    const timer = setTimeout(() => {
      debounceTimerRef.current = null;
      const task = { projectId, ai, serialized, version, file, resetCount };
      if (saveInFlightRef.current) {
        queuedSaveRef.current = task;
      } else {
        runSave(task);
      }
    }, 800);
    debounceTimerRef.current = timer;

    return () => clearTimer(debounceTimerRef);
  }, [projectId, ai, file, resetCount, runSave]);

  return { projectId, saveStatus };
}
