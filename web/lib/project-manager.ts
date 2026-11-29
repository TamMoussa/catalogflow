
import {
  createProject,
  saveProject,
  getProject,
  getAllProjects,
  getActiveProject,
  setActiveProject,
  renameProject,
  duplicateProject,
  deleteProject,
  type WorkspaceProject,
} from "./workspace-storage";

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface ProjectBackup<T = unknown> {
  application: "CatalogFlow";
  backupVersion: 1;
  exportedAt: string;
  project: WorkspaceProject<T>;
}

// CREATE WORKSPACE

export async function createWorkspace<T>(
  name: string,
  initialData: T,
  description = ""
): Promise<WorkspaceProject<T>> {
  const project = await createProject(
    name,
    initialData,
    description
  );

  await setActiveProject(project.id);

  return project;
}

// OPEN WORKSPACE

export async function openWorkspace<T = unknown>(
  projectId: string
): Promise<WorkspaceProject<T>> {
  const project = await getProject<T>(projectId);

  if (!project) {
    throw new Error("Workspace not found.");
  }

  await setActiveProject(projectId);

  return project;
}

// RESTORE LAST WORKSPACE

export async function restoreWorkspace<T = unknown>() {
  return getActiveProject<T>();
}

// SAVE WORKSPACE DATA

export async function saveWorkspace<T>(
  projectId: string,
  data: T
): Promise<WorkspaceProject<T>> {
  const project = await getProject<T>(projectId);

  if (!project) {
    throw new Error("Workspace not found.");
  }

  return saveProject({
    ...project,
    data,
  });
}

// LIST WORKSPACES

export async function listWorkspaces(): Promise<
  ProjectSummary[]
> {
  const projects = await getAllProjects();

  return projects.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    schemaVersion: project.schemaVersion,
  }));
}

// RENAME WORKSPACE

export async function renameWorkspace(
  projectId: string,
  name: string
) {
  return renameProject(projectId, name);
}

// DUPLICATE WORKSPACE

export async function duplicateWorkspace(
  projectId: string
) {
  return duplicateProject(projectId);
}

// DELETE WORKSPACE

export async function deleteWorkspace(
  projectId: string
): Promise<void> {
  await deleteProject(projectId);
}

// CREATE BACKUP

export async function createWorkspaceBackup(
  projectId: string
): Promise<ProjectBackup> {
  const project = await getProject(projectId);

  if (!project) {
    throw new Error("Workspace not found.");
  }

  return {
    application: "CatalogFlow",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    project,
  };
}

// DOWNLOAD BACKUP

export async function downloadWorkspaceBackup(
  projectId: string
): Promise<void> {
  const backup = await createWorkspaceBackup(
    projectId
  );

  const content = JSON.stringify(
    backup,
    null,
    2
  );

  const blob = new Blob([content], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const fileName = backup.project.name
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  const link = document.createElement("a");

  link.href = url;
  link.download =
    `${fileName || "workspace"}.catalogflow.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

// RESTORE BACKUP

export async function importWorkspaceBackup(
  file: File
): Promise<WorkspaceProject> {
  const content = await file.text();

  let backup: ProjectBackup;

  try {
    backup = JSON.parse(content);
  } catch {
    throw new Error("Invalid backup file.");
  }

  if (
    !backup ||
    backup.application !== "CatalogFlow" ||
    backup.backupVersion !== 1 ||
    !backup.project ||
    typeof backup.project.name !== "string" ||
    !backup.project.name.trim() ||
    backup.project.schemaVersion !== 1 ||
    !Object.prototype.hasOwnProperty.call(
      backup.project,
      "data"
    )
  ) {
    throw new Error(
      "Unsupported CatalogFlow backup."
    );
  }

  return createWorkspace(
    `${backup.project.name} (Restored)`,
    backup.project.data,
    typeof backup.project.description === "string"
      ? backup.project.description
      : ""
  );
}
