
import { saveWorkspace } from "./project-manager";

export type AutoSaveStatus =
  | "idle"
  | "pending"
  | "saving"
  | "saved"
  | "error";

export interface AutoSaveState {
  status: AutoSaveStatus;
  lastSavedAt: string | null;
  error: string | null;
}

export interface AutoSaveOptions {
  delay?: number;
  onStatusChange?: (state: AutoSaveState) => void;
}

export function createAutoSave<T>(
  projectId: string,
  options: AutoSaveOptions = {}
) {
  const delay = options.delay ?? 1000;

  let timer: ReturnType<typeof setTimeout> | null =
    null;

  let pending: { data: T } | null = null;
  let running: Promise<void> | null = null;
  let disposed = false;

  let state: AutoSaveState = {
    status: "idle",
    lastSavedAt: null,
    error: null,
  };

  function updateState(
    updates: Partial<AutoSaveState>
  ) {
    state = {
      ...state,
      ...updates,
    };

    options.onStatusChange?.({ ...state });
  }

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  async function drain(): Promise<void> {
    while (pending !== null) {
      const current = pending;
      pending = null;

      updateState({
        status: "saving",
        error: null,
      });

      try {
        const project = await saveWorkspace(
          projectId,
          current.data
        );

        updateState({
          status: pending ? "pending" : "saved",
          lastSavedAt: project.updatedAt,
          error: null,
        });
      } catch (error) {
        if (pending === null) {
          pending = current;
        }

        updateState({
          status: "error",
          error:
            error instanceof Error
              ? error.message
              : "Unable to save workspace.",
        });

        throw error;
      }
    }
  }

  async function flush(): Promise<void> {
    clearTimer();

    if (running) {
      await running;
    }

    if (pending === null) {
      return;
    }

    running = drain();

    try {
      await running;
    } finally {
      running = null;
    }
  }

  function schedule(data: T) {
    if (disposed) {
      throw new Error(
        "Auto save engine has been disposed."
      );
    }

    pending = {
      data: structuredClone(data),
    };

    clearTimer();

    updateState({
      status: "pending",
      error: null,
    });

    timer = setTimeout(() => {
      timer = null;

      void flush().catch(() => {
        // Error is available in AutoSaveState.
      });
    }, delay);
  }

  async function saveNow(data: T) {
    schedule(data);
    await flush();
  }

  function getState(): AutoSaveState {
    return { ...state };
  }

  function hasPendingChanges(): boolean {
    return pending !== null || running !== null;
  }

  async function dispose(): Promise<void> {
    disposed = true;
    clearTimer();
    await flush();
  }

  return {
    schedule,
    saveNow,
    flush,
    getState,
    hasPendingChanges,
    dispose,
  };
}

export function formatLastSaved(
  timestamp: string | null
): string {
  if (!timestamp) {
    return "Not saved yet";
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown save time";
  }

  return `Last saved at ${date.toLocaleTimeString(
    "en-US",
    {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }
  )}`;
}
