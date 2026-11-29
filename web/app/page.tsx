
"use client";

import ResearchWorkspace from "../components/research/research-workspace";


import { useMemo, useState, useEffect, useRef } from "react";

import {
  createWorkspace,
  openWorkspace,
  restoreWorkspace,
  listWorkspaces,
  renameWorkspace,
  duplicateWorkspace,
  deleteWorkspace,
  downloadWorkspaceBackup,
  importWorkspaceBackup,
  type ProjectSummary,
} from "../lib/project-manager";

import {
  createAutoSave,
  formatLastSaved,
  type AutoSaveState,
} from "../lib/auto-save";

import {
  importCatalogFiles,
  changeHeaderRow,
  type CatalogSheet,
} from "../lib/catalog-import";

import {
  autoMapColumns,
  getAvailableFields,
  updateColumnMapping,
  toggleColumnAudit,
  toggleColumn,
  createCustomField,
  type MappingResult,
  type FieldDefinition,
} from "../lib/column-mapping";

import {
  auditSheet,
  GUIDELINE_PROFILES,
  createAuditRule,
  type CatalogAuditResult,
  type GuidelineProfile,
  type RuleType,
} from "../lib/catalog-audit";

type Page =
  | "Dashboard"
  | "Data Workspace"
  | "Column Mapping"
  | "Guideline Manager"
  | "Product Catalog"
  | "Catalog Audit"
  | "Review Center"
  | "Export Center"
  | "Online Research";

const navigation: Page[] = [
  "Dashboard",
  "Data Workspace",
  "Column Mapping",
  "Guideline Manager",
  "Product Catalog",
  "Catalog Audit",
  "Online Research",
  "Review Center",
  "Export Center",
];

const panel =
  "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";

const primary =
  "rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-40";

const secondary =
  "rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50";

const inputStyle =
  "rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500";

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className={panel}>
      <p className="text-sm text-slate-500">
        {label}
      </p>

      <p className="mt-3 text-3xl font-semibold text-slate-900">
        {value}
      </p>

      {detail && (
        <p className="mt-2 text-xs text-slate-400">
          {detail}
        </p>
      )}
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className={`${panel} py-16 text-center`}>
      <h3 className="text-lg font-semibold">
        {title}
      </h3>

      <p className="mt-2 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

type WorkspaceData = {
  sheets: CatalogSheet[];
  activeSheetId: string;
  mappings: Record<string, MappingResult>;
  customFields: FieldDefinition[];
  profiles: GuidelineProfile[];
  profileId: string;
  results: Record<string, CatalogAuditResult>;
  approved: Record<string, string>;
};

function createEmptyWorkspace(): WorkspaceData {
  return {
    sheets: [],
    activeSheetId: "",
    mappings: {},
    customFields: [],
    profiles: structuredClone(GUIDELINE_PROFILES),
    profileId: GUIDELINE_PROFILES[0].id,
    results: {},
    approved: {},
  };
}

export default function Home() {
  const [projectId, setProjectId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [projectBusy, setProjectBusy] = useState(false);

  const [saveState, setSaveState] = useState<AutoSaveState>({
    status: "idle",
    lastSavedAt: null,
    error: null,
  });

  const autoSaveRef = useRef<
    ReturnType<typeof createAutoSave<WorkspaceData>> | null
  >(null);

  const backupInputRef = useRef<HTMLInputElement>(null);

  const [page, setPage] =
    useState<Page>("Dashboard");

  const [sheets, setSheets] =
    useState<CatalogSheet[]>([]);

  const [activeSheetId, setActiveSheetId] =
    useState("");

  const [mappings, setMappings] = useState<
    Record<string, MappingResult>
  >({});

  const [customFields, setCustomFields] =
    useState<FieldDefinition[]>([]);

  const [customFieldName, setCustomFieldName] =
    useState("");

  const [profiles, setProfiles] = useState<
    GuidelineProfile[]
  >(
    GUIDELINE_PROFILES.map((profile) => ({
      ...profile,
      rules: profile.rules.map((rule) => ({
        ...rule,
      })),
    }))
  );

  const [profileId, setProfileId] = useState(
    GUIDELINE_PROFILES[0].id
  );

  const [results, setResults] = useState<
    Record<string, CatalogAuditResult>
  >({});

  const [approved, setApproved] = useState<
    Record<string, string>
  >({});

  const [search, setSearch] = useState("");

  const [severity, setSeverity] =
    useState("all");

  const [tablePage, setTablePage] =
    useState(1);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [ruleName, setRuleName] =
    useState("");

  const [ruleField, setRuleField] =
    useState("englishName");

  const [ruleType, setRuleType] =
    useState<RuleType>("required");

  const [ruleParameter, setRuleParameter] =
    useState("");

  const [ruleSeverity, setRuleSeverity] =
    useState<"warning" | "critical">("warning");

  // WORKSPACE PERSISTENCE

  const workspaceData = useMemo<WorkspaceData>(
    () => ({
      sheets,
      activeSheetId,
      mappings,
      customFields,
      profiles,
      profileId,
      results,
      approved,
    }),
    [
      sheets,
      activeSheetId,
      mappings,
      customFields,
      profiles,
      profileId,
      results,
      approved,
    ]
  );

  function applyWorkspaceData(data: WorkspaceData) {
    setSheets(data.sheets);
    setActiveSheetId(data.activeSheetId);
    setMappings(data.mappings);
    setCustomFields(data.customFields);
    setProfiles(data.profiles);
    setProfileId(data.profileId);
    setResults(data.results);
    setApproved(data.approved);
    setSearch("");
    setTablePage(1);
    setSeverity("all");
  }

  useEffect(() => {
    let cancelled = false;

    async function initializeWorkspace() {
      try {
        let project =
          await restoreWorkspace<WorkspaceData>();

        if (!project) {
          const existing = await listWorkspaces();

          project = existing.length
            ? await openWorkspace<WorkspaceData>(
                existing[0].id
              )
            : await createWorkspace(
                "My First Workspace",
                createEmptyWorkspace()
              );
        }

        const projectList = await listWorkspaces();

        if (cancelled) return;

        applyWorkspaceData(project.data);
        setProjectId(project.id);
        setProjectName(project.name);
        setProjects(projectList);

        setSaveState({
          status: "saved",
          lastSavedAt: project.updatedAt,
          error: null,
        });

        setWorkspaceReady(true);
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to restore workspace."
        );
      }
    }

    void initializeWorkspace();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!workspaceReady || !projectId) return;

    let active = true;

    const engine = createAutoSave<WorkspaceData>(
      projectId,
      {
        delay: 800,
        onStatusChange: (state) => {
          if (active) setSaveState(state);
        },
      }
    );

    autoSaveRef.current = engine;

    return () => {
      active = false;

      if (autoSaveRef.current === engine) {
        autoSaveRef.current = null;
      }

      void engine.dispose().catch(console.error);
    };
  }, [workspaceReady, projectId]);

  useEffect(() => {
    if (!workspaceReady || projectBusy) return;

    autoSaveRef.current?.schedule(workspaceData);
  }, [workspaceData, workspaceReady, projectBusy, projectId]);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (autoSaveRef.current?.hasPendingChanges()) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };
  }, []);

  // PROJECT MANAGEMENT

  async function manageProject(
    action: () => Promise<void>
  ) {
    if (!workspaceReady || projectBusy || busy) return;

    setProjectBusy(true);
    setError("");
    setNotice("");

    try {
      await autoSaveRef.current?.saveNow(workspaceData);
      await action();
      setProjects(await listWorkspaces());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Workspace operation failed."
      );
    } finally {
      setProjectBusy(false);
    }
  }

  function activateProject(
    project: {
      id: string;
      name: string;
      updatedAt: string;
      data: WorkspaceData;
    }
  ) {
    applyWorkspaceData(project.data);
    setProjectId(project.id);
    setProjectName(project.name);
    setPage("Dashboard");

    setSaveState({
      status: "saved",
      lastSavedAt: project.updatedAt,
      error: null,
    });
  }

  function handleNewProject() {
    const name = window.prompt("New project name");

    if (!name?.trim()) return;

    void manageProject(async () => {
      const project = await createWorkspace(
        name,
        createEmptyWorkspace()
      );

      activateProject(project);
      setNotice("Workspace created successfully.");
    });
  }

  function handleOpenProject(id: string) {
    if (!id || id === projectId) return;

    void manageProject(async () => {
      const project =
        await openWorkspace<WorkspaceData>(id);

      activateProject(project);
      setNotice("Workspace opened successfully.");
    });
  }

  function handleRenameProject() {
    const name = window.prompt(
      "Rename project",
      projectName
    );

    if (!name?.trim()) return;

    void manageProject(async () => {
      const project = await renameWorkspace(
        projectId,
        name
      );

      setProjectName(project.name);
      setNotice("Workspace renamed.");
    });
  }

  function handleDuplicateProject() {
    void manageProject(async () => {
      const copy = await duplicateWorkspace(projectId);

      const project =
        await openWorkspace<WorkspaceData>(copy.id);

      activateProject(project);
      setNotice("Workspace duplicated.");
    });
  }

  function handleDeleteProject() {
    if (!window.confirm(
      "Permanently delete this workspace?"
    )) return;

    void manageProject(async () => {
      const remaining = (await listWorkspaces())
        .filter((project) => project.id !== projectId);

      const replacement = remaining.length
        ? await openWorkspace<WorkspaceData>(
            remaining[0].id
          )
        : await createWorkspace(
            "New Workspace",
            createEmptyWorkspace()
          );

      await deleteWorkspace(projectId);

      activateProject(replacement);
      setNotice("Workspace deleted.");
    });
  }

  function handleDownloadBackup() {
    void manageProject(async () => {
      await downloadWorkspaceBackup(projectId);
      setNotice("Workspace backup downloaded.");
    });
  }

  function handleRestoreBackup(file: File) {
    void manageProject(async () => {
      const restored = await importWorkspaceBackup(file);

      const project =
        await openWorkspace<WorkspaceData>(restored.id);

      activateProject(project);
      setNotice("Workspace backup restored.");
    });
  }

  const activeSheet = sheets.find(
    (sheet) => sheet.id === activeSheetId
  );

  const activeMapping = activeSheet
    ? mappings[activeSheet.id]
    : undefined;

  const activeProfile =
    profiles.find(
      (profile) => profile.id === profileId
    ) ?? profiles[0];

  const availableFields =
    getAvailableFields(customFields);

  const selectedSheets = sheets.filter(
    (sheet) => sheet.selected
  );

  const totalRows = selectedSheets.reduce(
    (total, sheet) =>
      total + sheet.totalProducts,
    0
  );

  const allResults = Object.values(results);

  const allIssues = allResults.flatMap(
    (result) => result.issues
  );

  const totalAuditedRows = allResults.reduce(
    (total, result) =>
      total + result.totalProducts,
    0
  );

  const totalValidated = allResults.reduce(
    (total, result) =>
      total + result.validatedProducts,
    0
  );

  const totalAffected = allResults.reduce(
    (total, result) =>
      total + result.productsWithIssues,
    0
  );

  const evaluatedRows =
    totalValidated + totalAffected;

  const quality = evaluatedRows
    ? Math.round(
        (totalValidated / evaluatedRows) * 100
      )
    : null;

  const criticalIssues = allIssues.filter(
    (issue) => issue.severity === "critical"
  ).length;

  const warningIssues = allIssues.filter(
    (issue) => issue.severity === "warning"
  ).length;

  const fileCount = new Set(
    sheets.map((sheet) => sheet.fileName)
  ).size;

  const filteredRows = useMemo(() => {
    if (!activeSheet) return [];

    const query = search.trim().toLowerCase();

    return activeSheet.rows
      .map((row, index) => ({
        row,
        index,
      }))
      .filter(({ row }) =>
        !query ||
        Object.values(row).some((value) =>
          value.toLowerCase().includes(query)
        )
      );
  }, [activeSheet, search]);

  const filteredIssues = allIssues.filter(
    (issue) => {
      const matchesSeverity =
        severity === "all" ||
        issue.severity === severity;

      const query = search.toLowerCase();

      const matchesSearch = [
        issue.itemId,
        issue.barcode,
        issue.productName,
        issue.field,
        issue.message,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );

      return matchesSeverity && matchesSearch;
    }
  );

  const pageSize = 50;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / pageSize)
  );

  const visibleRows = filteredRows.slice(
    (tablePage - 1) * pageSize,
    tablePage * pageSize
  );

  function invalidateAudit() {
    setResults({});
    setApproved({});
  }

  function navigate(nextPage: Page) {
    setPage(nextPage);
    setSearch("");
    setTablePage(1);
    setError("");
    setNotice("");
  }

  function selectSheet(id: string) {
    setActiveSheetId(id);
    setTablePage(1);
    setSearch("");
  }

  async function handleImport(files: FileList) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const workspace =
        await importCatalogFiles(files);

      const newSheets = workspace.sheets;

      const newMappings: Record<
        string,
        MappingResult
      > = {};

      newSheets.forEach((sheet) => {
        newMappings[sheet.id] = autoMapColumns(
          sheet,
          customFields
        );
      });

      setSheets((previous) => [
        ...previous,
        ...newSheets,
      ]);

      setMappings((previous) => ({
        ...previous,
        ...newMappings,
      }));

      if (newSheets.length) {
        selectSheet(newSheets[0].id);
        navigate("Data Workspace");

        setNotice(
          `Imported ${workspace.totalFiles} files, ` +
          `${workspace.totalSheets} worksheets and ` +
          `${workspace.totalRows} data rows.`
        );

        invalidateAudit();
      }

      if (workspace.errors.length) {
        setError(
          workspace.errors
            .map(
              (item) =>
                `${item.fileName}: ${item.message}`
            )
            .join(" | ")
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Import failed."
      );
    } finally {
      setBusy(false);
    }
  }

  function updateMapping(
    result: MappingResult
  ) {
    setMappings((previous) => ({
      ...previous,
      [result.sheetId]: result,
    }));

    invalidateAudit();
  }

  function updateHeader(
    sheet: CatalogSheet,
    headerRow: number
  ) {
    try {
      const updated = changeHeaderRow(
        sheet,
        headerRow
      );

      setSheets((previous) =>
        previous.map((item) =>
          item.id === updated.id
            ? updated
            : item
        )
      );

      updateMapping(
        autoMapColumns(updated, customFields)
      );

      setTablePage(1);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid header row."
      );
    }
  }

  function toggleSheet(
    id: string,
    selected: boolean
  ) {
    setSheets((previous) =>
      previous.map((sheet) =>
        sheet.id === id
          ? { ...sheet, selected }
          : sheet
      )
    );

    invalidateAudit();
  }

  function removeSheet(id: string) {
    const remaining = sheets.filter(
      (sheet) => sheet.id !== id
    );

    setSheets(remaining);

    setMappings((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });

    if (activeSheetId === id) {
      selectSheet(remaining[0]?.id ?? "");
    }

    invalidateAudit();
  }

  function addCustomField() {
    try {
      const field = createCustomField(
        customFieldName
      );

      setCustomFields((previous) => [
        ...previous,
        field,
      ]);

      setCustomFieldName("");
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create field."
      );
    }
  }

  function updateProfile(
    profile: GuidelineProfile
  ) {
    setProfiles((previous) =>
      previous.map((item) =>
        item.id === profile.id
          ? profile
          : item
      )
    );

    invalidateAudit();
  }

  function toggleRule(
    ruleId: string,
    enabled: boolean
  ) {
    updateProfile({
      ...activeProfile,
      rules: activeProfile.rules.map(
        (rule) =>
          rule.id === ruleId
            ? { ...rule, enabled }
            : rule
      ),
    });
  }

  function addRule() {
    if (!ruleName.trim()) {
      setError("Enter a rule name.");
      return;
    }

    const parameter = ruleParameter.trim();

    let parameters:
      Parameters<typeof createAuditRule>[4];

    if (
      ruleType === "minLength" ||
      ruleType === "maxLength" ||
      ruleType === "categoryDepth"
    ) {
      const number = Number(parameter);

      if (
        !parameter ||
        !Number.isInteger(number) ||
        number < 0
      ) {
        setError(
          "Enter a valid non-negative integer."
        );
        return;
      }

      parameters =
        ruleType === "minLength"
          ? { min: number }
          : { max: number };
    } else if (
      ruleType === "forbiddenWords" ||
      ruleType === "allowedValues"
    ) {
      const values = parameter
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);

      if (!values.length) {
        setError(
          "Enter at least one value."
        );
        return;
      }

      parameters =
        ruleType === "forbiddenWords"
          ? { words: values }
          : { values };
    } else if (ruleType === "language") {
      if (
        parameter !== "en" &&
        parameter !== "ar"
      ) {
        setError("Enter en or ar.");
        return;
      }

      parameters = {
        language: parameter,
      };
    } else if (ruleType === "number") {
      const number = Number(parameter);

      if (
        parameter &&
        !Number.isFinite(number)
      ) {
        setError("Enter a valid minimum.");
        return;
      }

      parameters = parameter
        ? { min: number }
        : {};
    }

    const rule = createAuditRule(
      ruleField,
      ruleName.trim(),
      ruleType,
      ruleSeverity,
      parameters
    );

    updateProfile({
      ...activeProfile,
      rules: [...activeProfile.rules, rule],
    });

    setRuleName("");
    setRuleParameter("");
    setError("");
    setNotice("Custom rule added.");
  }

  function runAudit() {
    setError("");
    setNotice("");

    if (!selectedSheets.length) {
      setError(
        "Select at least one worksheet."
      );
      return;
    }

    try {
      const nextResults: Record<
        string,
        CatalogAuditResult
      > = {};

      for (const sheet of selectedSheets) {
        const mapping = mappings[sheet.id];

        if (!mapping) {
          throw new Error(
            `Missing mapping for ${sheet.sheetName}.`
          );
        }

        if (mapping.conflicts.length) {
          throw new Error(
            `Resolve mapping conflicts in ${sheet.sheetName}: ` +
            mapping.conflicts.join(", ")
          );
        }

        nextResults[sheet.id] = auditSheet(
          sheet,
          mapping,
          {
            profile: activeProfile,
            customFields,
          }
        );
      }

      setResults(nextResults);
      setApproved({});
      navigate("Catalog Audit");

      setNotice(
        `Audit completed for ${selectedSheets.length} worksheets.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Audit failed."
      );
    }
  }

  function cellKey(
    sheetId: string,
    rowNumber: number,
    column: string
  ) {
    return JSON.stringify([
      sheetId,
      rowNumber,
      column,
    ]);
  }

  function approveChange(
    sheetId: string,
    rowNumber: number,
    column: string,
    value: string
  ) {
    const key = cellKey(
      sheetId,
      rowNumber,
      column
    );

    setApproved((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function undoChange(key: string) {
    setApproved((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function downloadCSV(
    fileName: string,
    data: string[][]
  ) {
    const escapeCell = (value: string) => {
      const safeValue =
        /^[\s]*[=+\-@\t\r]/.test(value)
          ? `'${value}`
          : value;

      return `"${safeValue.replace(
        /"/g,
        '""'
      )}"`;
    };

    const content = data
      .map((row) =>
        row.map(escapeCell).join(",")
      )
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", content],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    link.click();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  function exportSheet(
    sheet: CatalogSheet,
    applyChanges: boolean
  ) {
    const data = [
      sheet.headers,
      ...sheet.rows.map((row, index) =>
        sheet.headers.map((header) => {
          const key = cellKey(
            sheet.id,
            index + 1,
            header
          );

          return applyChanges
            ? approved[key] ??
                row[header] ??
                ""
            : row[header] ?? "";
        })
      ),
    ];

    const name = sheet.sheetName.replace(
      /[\\/:*?"<>|]/g,
      "_"
    );

    downloadCSV(
      `${name}-${applyChanges ? "reviewed" : "original"}.csv`,
      data
    );
  }

  function exportAudit() {
    downloadCSV("catalogflow-audit.csv", [
      [
        "File",
        "Sheet",
        "Source Row",
        "Item ID",
        "Barcode",
        "Product Name",
        "Field",
        "Severity",
        "Issue",
        "Current Value",
        "Suggested Value",
        "Approved Value",
      ],

      ...allIssues.map((issue) => [
        issue.fileName ?? "",
        issue.sheetName ?? "",
        String(
          issue.sourceRowNumber ??
          issue.rowNumber
        ),
        issue.itemId,
        issue.barcode,
        issue.productName,
        issue.field,
        issue.severity,
        issue.message,
        issue.currentValue,
        issue.suggestedValue,
        approved[
          cellKey(
            issue.sheetId ?? "",
            issue.rowNumber,
            issue.sourceColumn ?? ""
          )
        ] ?? "",
      ]),
    ]);
  }

  const descriptions: Record<Page, string> = {
    "Online Research": "Discover product information and research sources across your catalog.",

    Dashboard:
      "Monitor catalog quality and manage your product data.",

    "Data Workspace":
      "Import files, manage worksheets and configure source data.",

    "Column Mapping":
      "Map your source columns to standard or custom product fields.",

    "Guideline Manager":
      "Configure validation rules and product data standards.",

    "Product Catalog":
      "Explore and search your imported product data.",

    "Catalog Audit":
      "Review validation results across selected worksheets.",

    "Review Center":
      "Approve suggested corrections without modifying source data.",

    "Export Center":
      "Export original data, approved corrections and audit reports.",
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">

      {/* SIDEBAR */}

      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col overflow-y-auto bg-slate-950 p-5 text-white">

        <div className="mb-10 px-2 pt-2">
          <h1 className="text-2xl font-bold tracking-tight">
            Catalog
            <span className="text-violet-400">
              Flow
            </span>
          </h1>

          <p className="mt-2 text-xs text-slate-400">
            Intelligent Catalog Management
          </p>
        </div>

        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Active Project
          </p>

          <select
            value={projectId}
            disabled={!workspaceReady || projectBusy || busy}
            onChange={(e) => handleOpenProject(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-xs text-white"
          >
            {!workspaceReady && (
              <option value="">Loading workspace...</option>
            )}

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              ["New", handleNewProject],
              ["Rename", handleRenameProject],
              ["Duplicate", handleDuplicateProject],
              ["Backup", handleDownloadBackup],
              ["Restore", () => backupInputRef.current?.click()],
              ["Delete", handleDeleteProject],
            ].map(([label, action]) => (
              <button
                key={String(label)}
                disabled={!workspaceReady || projectBusy || busy}
                onClick={action as () => void}
                className="rounded-md bg-slate-800 px-2 py-2 text-xs text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                {String(label)}
              </button>
            ))}
          </div>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleRestoreBackup(file);
              e.target.value = "";
            }}
          />

          <div className="mt-3 border-t border-slate-800 pt-3">
            <p className={
              saveState.status === "error"
                ? "text-xs text-red-400"
                : saveState.status === "saved"
                ? "text-xs text-emerald-400"
                : "text-xs text-amber-400"
            }>
              {projectBusy
                ? "Processing workspace..."
                : saveState.status === "saved"
                ? "All changes saved"
                : saveState.status === "saving"
                ? "Saving..."
                : saveState.status === "pending"
                ? "Unsaved changes"
                : saveState.status === "error"
                ? "Save failed"
                : "Initializing..."}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              {formatLastSaved(saveState.lastSavedAt)}
            </p>

            {saveState.error && (
              <p className="mt-1 text-xs text-red-400">
                {saveState.error}
              </p>
            )}
          </div>
        </div>

        <nav className="space-y-1">
          {navigation.map((item) => (
            <button
              key={item}
              onClick={() => navigate(item)}
              className={`w-full rounded-lg px-4 py-3 text-left text-sm transition ${
                page === item
                  ? "bg-violet-600 font-medium text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-slate-800 px-2 pt-5">
          <p className="text-xs text-slate-400">
            CatalogFlow v0.3.0
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Smart Workspace
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main
        className="ml-64 min-h-screen min-w-0 p-8"
        inert={!workspaceReady || projectBusy}
      >

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-medium text-violet-600">
              CatalogFlow / Workspace
            </p>

            <h2 className="text-3xl font-semibold tracking-tight">
              {page === "Dashboard"
                ? "Catalog Overview"
                : page}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {descriptions[page]}
            </p>
          </div>

          <button
            className={primary}
            onClick={runAudit}
            disabled={!selectedSheets.length}
          >
            Run Catalog Audit
          </button>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        {/* DASHBOARD */}

        {page === "Dashboard" && (
          <div className="space-y-6">

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <Metric
                label="Selected Data Rows"
                value={totalRows}
                detail="Across selected worksheets"
              />

              <Metric
                label="Validated Rows"
                value={
                  allResults.length
                    ? totalValidated
                    : "—"
                }
              />

              <Metric
                label="Issues Detected"
                value={
                  allResults.length
                    ? allIssues.length
                    : "—"
                }
              />

              <Metric
                label="Catalog Quality"
                value={
                  quality === null
                    ? "—"
                    : `${quality}%`
                }
                detail="Based on applied checks"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <Metric
                label="Imported File Names"
                value={fileCount}
              />

              <Metric
                label="Worksheets"
                value={sheets.length}
              />

              <Metric
                label="Critical Issues"
                value={criticalIssues}
              />

              <Metric
                label="Warnings"
                value={warningIssues}
              />
            </div>

            <section className={panel}>
              <h3 className="text-xl font-semibold">
                Your Catalog Workspace
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Import, map, validate and review
                your catalog in one workspace.
              </p>

              <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    title: "01. Import Data",
                    target: "Data Workspace",
                    detail: "Excel and CSV files",
                  },
                  {
                    title: "02. Map Columns",
                    target: "Column Mapping",
                    detail: "Standard and custom fields",
                  },
                  {
                    title: "03. Configure Rules",
                    target: "Guideline Manager",
                    detail: "Validation profiles",
                  },
                  {
                    title: "04. Review Results",
                    target: "Review Center",
                    detail: "Approve corrections",
                  },
                ].map((step) => (
                  <button
                    key={step.title}
                    onClick={() =>
                      navigate(step.target as Page)
                    }
                    className="rounded-xl border border-slate-200 p-5 text-left hover:border-violet-400 hover:bg-violet-50"
                  >
                    <p className="font-semibold">
                      {step.title}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      {step.detail}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Online Product Intelligence
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Barcode research, source verification
                and AI content enrichment will be
                connected in a later release.
              </p>

              <span className="mt-4 inline-block rounded-md bg-slate-100 px-3 py-1 text-xs text-slate-500">
                Not connected
              </span>
            </section>
          </div>
        )}

        {/* DATA WORKSPACE */}

        {page === "Data Workspace" && (
          <div className="space-y-6">

            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Import Catalog Files
              </h3>

              <label
                onDragOver={(event) =>
                  event.preventDefault()
                }
                onDrop={(event) => {
                  event.preventDefault();

                  if (
                    !busy &&
                    event.dataTransfer.files.length
                  ) {
                    void handleImport(
                      event.dataTransfer.files
                    );
                  }
                }}
                className="mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/50 px-6 py-12 hover:bg-violet-50"
              >
                <span className="text-4xl text-violet-600">
                  ↑
                </span>

                <span className="mt-3 font-semibold">
                  {busy
                    ? "Importing files..."
                    : "Drop files here or browse"}
                </span>

                <span className="mt-2 text-xs text-slate-500">
                  XLSX and CSV · Multiple files supported
                </span>

                <input
                  type="file"
                  accept=".xlsx,.csv"
                  multiple
                  disabled={busy}
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files?.length) {
                      void handleImport(
                        event.target.files
                      );
                    }

                    event.target.value = "";
                  }}
                />
              </label>
            </section>

            <section className={panel}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">
                    Imported Worksheets
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {selectedSheets.length} selected
                    of {sheets.length} worksheets
                  </p>
                </div>

                <button
                  className={secondary}
                  onClick={() => {
                    setSheets((previous) =>
                      previous.map((sheet) => ({
                        ...sheet,
                        selected: true,
                      }))
                    );

                    invalidateAudit();
                  }}
                >
                  Select All
                </button>
              </div>

              {!sheets.length && (
                <p className="py-8 text-center text-sm text-slate-400">
                  No files imported yet.
                </p>
              )}

              <div className="space-y-3">
                {sheets.map((sheet) => (
                  <div
                    key={sheet.id}
                    className={`rounded-xl border p-4 ${
                      activeSheetId === sheet.id
                        ? "border-violet-300 bg-violet-50/30"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <input
                        type="checkbox"
                        checked={sheet.selected}
                        onChange={(event) =>
                          toggleSheet(
                            sheet.id,
                            event.target.checked
                          )
                        }
                        className="h-4 w-4 accent-violet-600"
                      />

                      <button
                        onClick={() =>
                          selectSheet(sheet.id)
                        }
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="font-semibold">
                          {sheet.sheetName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {sheet.fileName}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          {sheet.totalProducts} rows ·{" "}
                          {sheet.headers.length} columns
                        </p>
                      </button>

                      <label className="text-xs text-slate-500">
                        Header row

                        <input
                          key={`${sheet.id}-${sheet.headerRow}`}
                          type="number"
                          min={1}
                          max={Math.max(
                            sheet.rawRows.length,
                            1
                          )}
                          defaultValue={
                            sheet.headerRow
                          }
                          onBlur={(event) => {
                            const value = Number(
                              event.target.value
                            );

                            if (
                              value !== sheet.headerRow
                            ) {
                              updateHeader(
                                sheet,
                                value
                              );
                            }
                          }}
                          className={`${inputStyle} ml-2 w-20`}
                        />
                      </label>

                      <button
                        className={secondary}
                        onClick={() => {
                          selectSheet(sheet.id);
                          navigate("Column Mapping");
                        }}
                      >
                        Map Columns
                      </button>

                      <button
                        onClick={() =>
                          removeSheet(sheet.id)
                        }
                        className="text-xs text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>

                    {sheet.warnings.map(
                      (warning, index) => (
                        <p
                          key={index}
                          className="mt-2 text-xs text-amber-600"
                        >
                          {warning}
                        </p>
                      )
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* COLUMN MAPPING */}

        {page === "Column Mapping" && (
          <div className="space-y-6">
            {!activeSheet || !activeMapping ? (
              <EmptyState
                title="No worksheet selected"
                description="Import a file from Data Workspace first."
              />
            ) : (
              <>
                <section className={panel}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <select
                      value={activeSheetId}
                      onChange={(event) =>
                        selectSheet(event.target.value)
                      }
                      className={inputStyle}
                    >
                      {sheets.map((sheet) => (
                        <option
                          key={sheet.id}
                          value={sheet.id}
                        >
                          {sheet.fileName} /{" "}
                          {sheet.sheetName}
                        </option>
                      ))}
                    </select>

                    <button
                      className={secondary}
                      onClick={() =>
                        updateMapping(
                          autoMapColumns(
                            activeSheet,
                            customFields
                          )
                        )
                      }
                    >
                      Auto Map Columns
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-4">
                    <Metric
                      label="Total Columns"
                      value={
                        activeMapping.totalColumns
                      }
                    />

                    <Metric
                      label="Mapped"
                      value={
                        activeMapping.mappedCount
                      }
                    />

                    <Metric
                      label="Unmapped / Disabled"
                      value={
                        activeMapping.unmappedCount
                      }
                    />
                  </div>
                </section>

                <section className={panel}>
                  <h3 className="font-semibold">
                    Create Custom Field
                  </h3>

                  <div className="mt-4 flex gap-3">
                    <input
                      value={customFieldName}
                      onChange={(event) =>
                        setCustomFieldName(
                          event.target.value
                        )
                      }
                      placeholder="Custom field name"
                      className={`${inputStyle} flex-1`}
                    />

                    <button
                      className={primary}
                      onClick={addCustomField}
                    >
                      Add Field
                    </button>
                  </div>
                </section>

                {activeMapping.conflicts.length > 0 && (
                  <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    Mapping conflicts:{" "}
                    {activeMapping.conflicts.join(", ")}
                  </div>
                )}

                <section className={`${panel} overflow-x-auto`}>
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="p-3">
                          Source Column
                        </th>
                        <th className="p-3">
                          Sample
                        </th>
                        <th className="p-3">
                          Mapped Field
                        </th>
                        <th className="p-3">
                          Match
                        </th>
                        <th className="p-3">
                          Include
                        </th>
                        <th className="p-3">
                          Audit
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {activeMapping.mappings.map(
                        (mapping) => {
                          const column =
                            activeSheet.columns.find(
                              (item) =>
                                item.id ===
                                mapping.columnId
                            );

                          return (
                            <tr
                              key={mapping.columnId}
                              className="border-b border-slate-100"
                            >
                              <td className="p-3 font-medium">
                                {mapping.sourceColumn}
                              </td>

                              <td className="max-w-48 truncate p-3 text-xs text-slate-500">
                                {column?.sampleValues[0] ??
                                  "—"}
                              </td>

                              <td className="p-3">
                                <select
                                  className={`${inputStyle} w-56`}
                                  value={
                                    mapping.fieldId ??
                                    ""
                                  }
                                  onChange={(event) =>
                                    updateMapping(
                                      updateColumnMapping(
                                        activeMapping,
                                        mapping.columnId,
                                        event.target.value ||
                                          null
                                      )
                                    )
                                  }
                                >
                                  <option value="">
                                    Unmapped
                                  </option>

                                  {availableFields.map(
                                    (field) => (
                                      <option
                                        key={field.id}
                                        value={field.id}
                                      >
                                        {field.label}
                                      </option>
                                    )
                                  )}
                                </select>
                              </td>

                              <td className="p-3 text-xs text-slate-500">
                                {mapping.method ===
                                "manual"
                                  ? "Manual"
                                  : `${mapping.confidence}%`}
                              </td>

                              <td className="p-3">
                                <input
                                  type="checkbox"
                                  checked={
                                    mapping.enabled
                                  }
                                  onChange={(event) =>
                                    updateMapping(
                                      toggleColumn(
                                        activeMapping,
                                        mapping.columnId,
                                        event.target.checked
                                      )
                                    )
                                  }
                                  className="accent-violet-600"
                                />
                              </td>

                              <td className="p-3">
                                <input
                                  type="checkbox"
                                  disabled={
                                    !mapping.fieldId ||
                                    !mapping.enabled
                                  }
                                  checked={
                                    mapping.auditEnabled &&
                                    mapping.enabled
                                  }
                                  onChange={(event) =>
                                    updateMapping(
                                      toggleColumnAudit(
                                        activeMapping,
                                        mapping.columnId,
                                        event.target.checked
                                      )
                                    )
                                  }
                                  className="accent-violet-600"
                                />
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </section>

                <button
                  className={primary}
                  onClick={() =>
                    navigate("Guideline Manager")
                  }
                >
                  Continue to Guidelines
                </button>
              </>
            )}
          </div>
        )}

        {/* GUIDELINE MANAGER */}

        {page === "Guideline Manager" && (
          <div className="space-y-6">
            <section className={panel}>
              <h3 className="font-semibold">
                Guideline Profile
              </h3>

              <select
                className={`${inputStyle} mt-4 w-full`}
                value={profileId}
                onChange={(event) => {
                  setProfileId(event.target.value);
                  invalidateAudit();
                }}
              >
                {profiles.map((profile) => (
                  <option
                    key={profile.id}
                    value={profile.id}
                  >
                    {profile.name}
                  </option>
                ))}
              </select>

              <p className="mt-3 text-sm text-slate-500">
                {activeProfile.description}
              </p>
            </section>

            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Create Custom Rule
              </h3>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <input
                  className={inputStyle}
                  placeholder="Rule name"
                  value={ruleName}
                  onChange={(event) =>
                    setRuleName(event.target.value)
                  }
                />

                <select
                  className={inputStyle}
                  value={ruleField}
                  onChange={(event) =>
                    setRuleField(event.target.value)
                  }
                >
                  {availableFields.map((field) => (
                    <option
                      key={field.id}
                      value={field.id}
                    >
                      {field.label}
                    </option>
                  ))}
                </select>

                <select
                  className={inputStyle}
                  value={ruleType}
                  onChange={(event) =>
                    setRuleType(
                      event.target.value as RuleType
                    )
                  }
                >
                  {[
                    "required",
                    "unique",
                    "barcode",
                    "whitespace",
                    "units",
                    "language",
                    "htmlList",
                    "url",
                    "number",
                    "minLength",
                    "maxLength",
                    "forbiddenWords",
                    "allowedValues",
                    "categoryDepth",
                  ].map((type) => (
                    <option
                      key={type}
                      value={type}
                    >
                      {type}
                    </option>
                  ))}
                </select>

                <select
                  className={inputStyle}
                  value={ruleSeverity}
                  onChange={(event) =>
                    setRuleSeverity(
                      event.target.value as
                        | "critical"
                        | "warning"
                    )
                  }
                >
                  <option value="warning">
                    Warning
                  </option>

                  <option value="critical">
                    Critical
                  </option>
                </select>

                {[
                  "language",
                  "number",
                  "minLength",
                  "maxLength",
                  "forbiddenWords",
                  "allowedValues",
                  "categoryDepth",
                ].includes(ruleType) && (
                  <input
                    className={inputStyle}
                    placeholder={
                      ruleType === "language"
                        ? "en or ar"
                        : ruleType === "number"
                          ? "Minimum value (optional)"
                          : [
                                "forbiddenWords",
                                "allowedValues",
                              ].includes(ruleType)
                            ? "Comma-separated values"
                            : "Numeric limit"
                    }
                    value={ruleParameter}
                    onChange={(event) =>
                      setRuleParameter(
                        event.target.value
                      )
                    }
                  />
                )}
              </div>

              <button
                className={`${primary} mt-4`}
                onClick={addRule}
              >
                Add Validation Rule
              </button>
            </section>

            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Validation Rules
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {
                  activeProfile.rules.filter(
                    (rule) => rule.enabled
                  ).length
                }{" "}
                active rules
              </p>

              <div className="mt-5 divide-y divide-slate-100">
                {activeProfile.rules.map(
                  (rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center gap-4 py-4"
                    >
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={(event) =>
                          toggleRule(
                            rule.id,
                            event.target.checked
                          )
                        }
                        className="h-4 w-4 accent-violet-600"
                      />

                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {rule.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {
                            availableFields.find(
                              (field) =>
                                field.id ===
                                rule.fieldId
                            )?.label
                          }{" "}
                          · {rule.type}
                        </p>
                      </div>

                      <span
                        className={`rounded-md px-2 py-1 text-xs ${
                          rule.severity === "critical"
                            ? "bg-red-50 text-red-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {rule.severity}
                      </span>
                    </div>
                  )
                )}
              </div>
            </section>
          </div>
        )}

        {/* PRODUCT CATALOG */}

        {page === "Product Catalog" && (
          <div className="space-y-5">
            {!activeSheet ? (
              <EmptyState
                title="No catalog imported"
                description="Import your product files to begin."
              />
            ) : (
              <>
                <section className={panel}>
                  <div className="flex flex-wrap gap-3">
                    <select
                      className={inputStyle}
                      value={activeSheetId}
                      onChange={(event) =>
                        selectSheet(event.target.value)
                      }
                    >
                      {sheets.map((sheet) => (
                        <option
                          key={sheet.id}
                          value={sheet.id}
                        >
                          {sheet.fileName} /{" "}
                          {sheet.sheetName}
                        </option>
                      ))}
                    </select>

                    <input
                      className={`${inputStyle} min-w-48 flex-1`}
                      placeholder="Search any column..."
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setTablePage(1);
                      }}
                    />
                  </div>

                  <p className="mt-4 text-xs text-slate-500">
                    Showing {filteredRows.length} of{" "}
                    {activeSheet.totalProducts} rows
                  </p>
                </section>

                <section className={`${panel} overflow-x-auto`}>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-3">
                          Row
                        </th>

                        {activeSheet.headers.map(
                          (header) => (
                            <th
                              key={header}
                              className="min-w-40 whitespace-nowrap p-3"
                            >
                              {header}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {visibleRows.map(
                        ({ row, index }) => (
                          <tr
                            key={index}
                            className="border-b border-slate-100 hover:bg-slate-50"
                          >
                            <td className="p-3 text-slate-400">
                              {
                                activeSheet
                                  .sourceRowNumbers[index]
                              }
                            </td>

                            {activeSheet.headers.map(
                              (header) => (
                                <td
                                  key={header}
                                  dir="auto"
                                  title={row[header]}
                                  className="max-w-72 truncate p-3"
                                >
                                  {row[header] || "—"}
                                </td>
                              )
                            )}
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </section>

                <div className="flex items-center justify-between">
                  <button
                    className={secondary}
                    disabled={tablePage <= 1}
                    onClick={() =>
                      setTablePage(
                        (previous) => previous - 1
                      )
                    }
                  >
                    Previous
                  </button>

                  <span className="text-sm text-slate-500">
                    Page {tablePage} of {totalPages}
                  </span>

                  <button
                    className={secondary}
                    disabled={
                      tablePage >= totalPages
                    }
                    onClick={() =>
                      setTablePage(
                        (previous) => previous + 1
                      )
                    }
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* CATALOG AUDIT */}

        {page === "Catalog Audit" && (
          <div className="space-y-6">
            {!allResults.length ? (
              <EmptyState
                title="No audit results"
                description="Select worksheets and run Catalog Audit."
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  <Metric
                    label="Audited Sheet Rows"
                    value={totalAuditedRows}
                  />

                  <Metric
                    label="Quality Score"
                    value={
                      quality === null
                        ? "N/A"
                        : `${quality}%`
                    }
                  />

                  <Metric
                    label="Critical Issues"
                    value={criticalIssues}
                  />

                  <Metric
                    label="Warnings"
                    value={warningIssues}
                  />
                </div>

                <section className={panel}>
                  <h3 className="mb-4 text-lg font-semibold">
                    Worksheet Health
                  </h3>

                  <div className="space-y-4">
                    {Object.entries(results).map(
                      ([sheetId, result]) => (
                        <div
                          key={sheetId}
                          className="rounded-xl border border-slate-200 p-4"
                        >
                          <p className="font-semibold">
                            {
                              sheets.find(
                                (sheet) =>
                                  sheet.id === sheetId
                              )?.sheetName
                            }
                          </p>

                          <div className="mt-4 grid grid-cols-3 gap-4">
                            {[
                              {
                                label: "Quality",
                                value:
                                  result.hasChecks
                                    ? `${result.qualityScore}%`
                                    : "N/A",
                              },
                              {
                                label: "Completeness",
                                value:
                                  `${result.completeness}%`,
                              },
                              {
                                label: "Coverage",
                                value:
                                  `${result.coverage}%`,
                              },
                            ].map((metric) => (
                              <div key={metric.label}>
                                <p className="text-xs text-slate-500">
                                  {metric.label}
                                </p>

                                <p className="mt-1 text-xl font-semibold">
                                  {metric.value}
                                </p>
                              </div>
                            ))}
                          </div>

                          {result.missingColumns.length >
                            0 && (
                            <p className="mt-4 text-xs text-amber-600">
                              Unmapped required fields:{" "}
                              {result.missingColumns.join(
                                ", "
                              )}
                            </p>
                          )}

                          <p className="mt-3 text-xs text-slate-500">
                            {result.appliedRules} rules applied ·{" "}
                            {result.skippedRules} skipped
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </section>

                <section className={`${panel} overflow-x-auto`}>
                  <div className="mb-5 flex flex-wrap gap-3">
                    <input
                      className={`${inputStyle} flex-1`}
                      placeholder="Search audit issues..."
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                    />

                    <select
                      className={inputStyle}
                      value={severity}
                      onChange={(event) =>
                        setSeverity(event.target.value)
                      }
                    >
                      <option value="all">
                        All Severities
                      </option>

                      <option value="critical">
                        Critical
                      </option>

                      <option value="warning">
                        Warning
                      </option>
                    </select>

                    <button
                      className={secondary}
                      onClick={exportAudit}
                    >
                      Export Report
                    </button>
                  </div>

                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        {[
                          "Sheet / Row",
                          "Item ID",
                          "Barcode",
                          "Field",
                          "Severity",
                          "Issue",
                          "Current Value",
                        ].map((header) => (
                          <th
                            key={header}
                            className="p-3"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredIssues.map(
                        (issue, index) => (
                          <tr
                            key={index}
                            className="border-b border-slate-100"
                          >
                            <td className="p-3">
                              {issue.sheetName}
                              {" / "}
                              {issue.sourceRowNumber}
                            </td>

                            <td className="p-3">
                              {issue.itemId || "—"}
                            </td>

                            <td className="p-3">
                              {issue.barcode || "—"}
                            </td>

                            <td className="p-3">
                              {issue.field}
                            </td>

                            <td
                              className={`p-3 ${
                                issue.severity ===
                                "critical"
                                  ? "text-red-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {issue.severity}
                            </td>

                            <td className="p-3">
                              {issue.message}
                            </td>

                            <td
                              dir="auto"
                              className="max-w-64 break-words p-3"
                            >
                              {issue.currentValue || "—"}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>

                  {!filteredIssues.length && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No matching issues.
                    </p>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* REVIEW CENTER */}

        {page === "Online Research" && (
          <ResearchWorkspace
            sheets={sheets}
            mappings={mappings}
            customFields={customFields}
          />
        )}

        {page === "Review Center" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <Metric
                label="Suggested Corrections"
                value={
                  allIssues.filter(
                    (issue) =>
                      issue.suggestedValue !== "" &&
                      issue.suggestedValue !==
                        issue.currentValue
                  ).length
                }
              />

              <Metric
                label="Approved Cells"
                value={Object.keys(approved).length}
              />
            </div>

            {!allIssues.length && (
              <EmptyState
                title="No issues to review"
                description="Run an audit to generate review items."
              />
            )}

            {allIssues.map((issue, index) => {
              const key = cellKey(
                issue.sheetId ?? "",
                issue.rowNumber,
                issue.sourceColumn ?? ""
              );

              const isApproved =
                Object.prototype.hasOwnProperty.call(
                  approved,
                  key
                );

              const hasSuggestion =
                issue.suggestedValue !== "" &&
                issue.suggestedValue !==
                  issue.currentValue;

              return (
                <section
                  key={index}
                  className={panel}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">
                        {issue.productName ||
                          issue.itemId ||
                          "Product row"}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {issue.sheetName} · Row{" "}
                        {issue.sourceRowNumber} ·{" "}
                        {issue.field}
                      </p>
                    </div>

                    <span className="text-xs text-slate-500">
                      {isApproved
                        ? "Cell approved"
                        : "Pending review"}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-600">
                    {issue.message}
                  </p>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        BEFORE
                      </p>

                      <p
                        dir="auto"
                        className="break-words text-sm"
                      >
                        {issue.currentValue || "Empty"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="mb-2 text-xs font-semibold text-violet-600">
                        AFTER
                      </p>

                      <textarea
                        key={`${key}-${index}-${approved[key] ?? ""}`}
                        id={`review-${index}`}
                        dir="auto"
                        rows={4}
                        className={`${inputStyle} w-full`}
                        defaultValue={
                          approved[key] ??
                          (hasSuggestion
                            ? issue.suggestedValue
                            : issue.currentValue)
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      className={primary}
                      disabled={
                        !issue.sheetId ||
                        !issue.sourceColumn
                      }
                      onClick={() => {
                        const element =
                          document.getElementById(
                            `review-${index}`
                          ) as HTMLTextAreaElement | null;

                        if (
                          element &&
                          issue.sheetId &&
                          issue.sourceColumn
                        ) {
                          approveChange(
                            issue.sheetId,
                            issue.rowNumber,
                            issue.sourceColumn,
                            element.value
                          );
                        }
                      }}
                    >
                      Approve Value
                    </button>

                    {isApproved && (
                      <button
                        className={secondary}
                        onClick={() =>
                          undoChange(key)
                        }
                      >
                        Undo Approval
                      </button>
                    )}
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    Approvals apply to the entire cell.
                    Multiple issues in the same cell share
                    one approved value.
                  </p>
                </section>
              );
            })}
          </div>
        )}

        {/* EXPORT CENTER */}

        {page === "Export Center" && (
          <div className="space-y-6">
            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Export Audit Report
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Export detected issues, original values,
                suggested corrections and approved values.
              </p>

              <button
                className={`${primary} mt-4`}
                disabled={!allResults.length}
                onClick={exportAudit}
              >
                Download Audit CSV
              </button>
            </section>

            <section className={panel}>
              <h3 className="text-lg font-semibold">
                Export Worksheets
              </h3>

              <div className="mt-5 space-y-3">
                {sheets.map((sheet) => (
                  <div
                    key={sheet.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-medium">
                        {sheet.sheetName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {sheet.fileName} ·{" "}
                        {sheet.totalProducts} rows
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        className={secondary}
                        onClick={() =>
                          exportSheet(sheet, false)
                        }
                      >
                        Original CSV
                      </button>

                      <button
                        className={primary}
                        onClick={() =>
                          exportSheet(sheet, true)
                        }
                      >
                        Reviewed CSV
                      </button>
                    </div>
                  </div>
                ))}

                {!sheets.length && (
                  <p className="text-sm text-slate-500">
                    No worksheets available.
                  </p>
                )}
              </div>
            </section>

            <p className="text-xs text-slate-500">
              CSV exports preserve imported text values
              and column order. Potential spreadsheet
              formulas are escaped for safety.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
