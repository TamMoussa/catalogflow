
import { openDB, type DBSchema } from "idb";

const DB_NAME = "catalogflow-workspace";
const DB_VERSION = 1;

export interface WorkspaceProject<T = unknown> {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
  data: T;
}

interface CatalogFlowDB extends DBSchema {
  projects: {
    key: string;
    value: WorkspaceProject;
    indexes: {
      "by-updatedAt": string;
    };
  };

  settings: {
    key: string;
    value: unknown;
  };
}

function getDatabase() {
  if (typeof window === "undefined") {
    throw new Error(
      "Workspace storage is only available in the browser."
    );
  }

  return openDB<CatalogFlowDB>(
    DB_NAME,
    DB_VERSION,
    {
      upgrade(db) {
        if (!db.objectStoreNames.contains("projects")) {
          const store = db.createObjectStore(
            "projects",
            { keyPath: "id" }
          );

          store.createIndex(
            "by-updatedAt",
            "updatedAt"
          );
        }

        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings");
        }
      },
    }
  );
}

// CREATE PROJECT

export async function createProject<T>(
  name: string,
  data: T,
  description = ""
): Promise<WorkspaceProject<T>> {
  if (!name.trim()) {
    throw new Error("Project name is required.");
  }

  const now = new Date().toISOString();

  const project: WorkspaceProject<T> = {
    id: crypto.randomUUID(),
    name: name.trim(),
    description,
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
    data,
  };

  const db = await getDatabase();

  await db.add("projects", project);

  return project;
}

// SAVE PROJECT

export async function saveProject<T>(
  project: WorkspaceProject<T>
): Promise<WorkspaceProject<T>> {
  const db = await getDatabase();

  const updatedProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };

  await db.put("projects", updatedProject);

  return updatedProject;
}

// GET PROJECT

export async function getProject<T = unknown>(
  id: string
): Promise<WorkspaceProject<T> | undefined> {
  const db = await getDatabase();

  return (await db.get(
    "projects",
    id
  )) as WorkspaceProject<T> | undefined;
}

// GET ALL PROJECTS

export async function getAllProjects() {
  const db = await getDatabase();

  const projects = await db.getAllFromIndex(
    "projects",
    "by-updatedAt"
  );

  return projects.reverse();
}

// RENAME PROJECT

export async function renameProject(
  id: string,
  name: string
) {
  if (!name.trim()) {
    throw new Error("Project name is required.");
  }

  const project = await getProject(id);

  if (!project) {
    throw new Error("Project not found.");
  }

  return saveProject({
    ...project,
    name: name.trim(),
  });
}

// DUPLICATE PROJECT

export async function duplicateProject(
  id: string
) {
  const project = await getProject(id);

  if (!project) {
    throw new Error("Project not found.");
  }

  return createProject(
    `${project.name} (Copy)`,
    structuredClone(project.data),
    project.description
  );
}

// DELETE PROJECT

export async function deleteProject(
  id: string
): Promise<void> {
  const db = await getDatabase();

  const tx = db.transaction(
    ["projects", "settings"],
    "readwrite"
  );

  await tx.objectStore("projects").delete(id);

  const activeProjectId = await tx
    .objectStore("settings")
    .get("activeProjectId");

  if (activeProjectId === id) {
    await tx
      .objectStore("settings")
      .delete("activeProjectId");
  }

  await tx.done;
}

// SAVE SETTINGS

export async function saveSetting<T>(
  key: string,
  value: T
): Promise<void> {
  const db = await getDatabase();

  await db.put("settings", value, key);
}

// GET SETTINGS

export async function getSetting<T>(
  key: string
): Promise<T | undefined> {
  const db = await getDatabase();

  return (await db.get(
    "settings",
    key
  )) as T | undefined;
}

// ACTIVE PROJECT

export async function setActiveProject(
  id: string
): Promise<void> {
  const project = await getProject(id);

  if (!project) {
    throw new Error("Project not found.");
  }

  await saveSetting("activeProjectId", id);
}

export async function getActiveProject<T = unknown>() {
  const id = await getSetting<string>(
    "activeProjectId"
  );

  if (!id) {
    return undefined;
  }

  return getProject<T>(id);
}

// STORAGE INFORMATION

export async function getStorageInfo() {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage?.estimate
  ) {
    return null;
  }

  const estimate =
    await navigator.storage.estimate();

  const usage = estimate.usage ?? 0;
  const quota = estimate.quota ?? 0;

  return {
    usage,
    quota,
    usageMB: Number(
      (usage / 1024 / 1024).toFixed(2)
    ),
    quotaMB: Number(
      (quota / 1024 / 1024).toFixed(2)
    ),
    percentage:
      quota > 0
        ? Number(
            ((usage / quota) * 100).toFixed(2)
          )
        : 0,
  };
}

// REQUEST PERSISTENT STORAGE

export async function requestPersistentStorage() {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage?.persist
  ) {
    return false;
  }

  return navigator.storage.persist();
}
