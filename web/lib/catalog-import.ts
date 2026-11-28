
import ExcelJS from "exceljs";
import Papa from "papaparse";

// ==========================================
// CATALOGFLOW — SMART IMPORT ENGINE
// ==========================================

export type CatalogRow = Record<string, string>;

export interface CatalogImportResult {
  fileName: string;
  headers: string[];
  rows: CatalogRow[];
  totalProducts: number;
}

export interface CatalogColumn {
  id: string;
  originalName: string;
  name: string;
  index: number;
  sampleValues: string[];
  emptyCount: number;
  filledCount: number;
}

export interface CatalogSheet {
  id: string;
  fileName: string;
  sheetName: string;
  headers: string[];
  columns: CatalogColumn[];
  rows: CatalogRow[];
  rawRows: string[][];
  sourceRowNumbers: number[];
  totalProducts: number;
  headerRow: number;
  selected: boolean;
  warnings: string[];
}

export interface CatalogFile {
  id: string;
  fileName: string;
  fileSize: number;
  extension: string;
  importedAt: string;
  sheets: CatalogSheet[];
  totalSheets: number;
  totalRows: number;
}

export interface CatalogWorkspace {
  files: CatalogFile[];
  sheets: CatalogSheet[];
  totalFiles: number;
  totalSheets: number;
  totalRows: number;
  errors: {
    fileName: string;
    message: string;
  }[];
}

// ==========================================
// UTILITIES
// ==========================================

function createId(): string {
  return crypto.randomUUID();
}

// ==========================================
// SAFE VALUE CONVERSION
// ==========================================

function toSafeString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? String(value)
      : "";
  }

  if (typeof value === "boolean") {
    return value ? "TRUE" : "FALSE";
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? ""
      : value.toISOString();
  }

  if (typeof value === "object") {
    const data = value as Record<string, unknown>;

    // Excel formula results
    if (
      "formula" in data ||
      "sharedFormula" in data
    ) {
      return toSafeString(data.result);
    }

    // Excel rich text
    if (Array.isArray(data.richText)) {
      return data.richText
        .map((part) => {
          if (
            part &&
            typeof part === "object" &&
            "text" in part
          ) {
            return toSafeString(part.text);
          }

          return "";
        })
        .join("");
    }

    // Excel hyperlinks
    if ("hyperlink" in data) {
      return toSafeString(
        data.text ?? data.hyperlink
      );
    }

    // Excel error values
    if ("error" in data) {
      return toSafeString(data.error);
    }

    if ("text" in data) {
      return toSafeString(data.text);
    }

    try {
      return JSON.stringify(value) ?? "";
    } catch {
      return "";
    }
  }

  return String(value);
}

function hasContent(row: unknown[]): boolean {
  return row.some(
    (value) => toSafeString(value).trim() !== ""
  );
}

export function normalizeHeader(
  value: string
): string {
  return toSafeString(value)
    .normalize("NFKC")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_:./-]+/g, "");
}

// ==========================================
// EXCEL CELL CONVERSION
// ==========================================

function readExcelCell(
  cell: ExcelJS.Cell
): string {
  const value = cell.value;

  if (value === null || value === undefined) {
    return "";
  }

  // Preserve original text values
  if (typeof value === "string") {
    return value;
  }

  // Preserve numbers and zero-padded identifiers
  if (typeof value === "number") {
    const format = cell.numFmt ?? "";

    if (
      Number.isSafeInteger(value) &&
      value >= 0 &&
      /^0+$/.test(format)
    ) {
      return String(value).padStart(
        format.length,
        "0"
      );
    }

    return toSafeString(value);
  }

  // Dates, formulas, rich text, links and errors
  return toSafeString(value);
}

// ==========================================
// HEADER DETECTION
// ==========================================

export function detectHeaderRow(
  rawRows: string[][]
): number {
  const index = rawRows.findIndex(hasContent);

  return index >= 0 ? index + 1 : 1;
}

function createUniqueHeaders(
  originalHeaders: string[]
): string[] {
  const used = new Set<string>();

  return originalHeaders.map((value, index) => {
    const baseName =
      toSafeString(value)
        .replace(/^\uFEFF/, "")
        .trim() ||
      `Column ${index + 1}`;

    let name = baseName;
    let suffix = 2;

    while (used.has(name.toLowerCase())) {
      name = `${baseName} (${suffix})`;
      suffix++;
    }

    used.add(name.toLowerCase());

    return name;
  });
}

// ==========================================
// COLUMN ANALYSIS
// ==========================================

function analyzeColumns(
  headers: string[],
  originalHeaders: string[],
  rows: CatalogRow[]
): CatalogColumn[] {
  return headers.map((header, index) => {
    const values = rows.map((row) =>
      toSafeString(row[header])
    );

    const filledValues = values.filter(
      (value) => value.trim() !== ""
    );

    return {
      id: `column-${index + 1}`,
      originalName:
        originalHeaders[index] ?? "",
      name: header,
      index,
      sampleValues: [
        ...new Set(filledValues),
      ].slice(0, 5),
      emptyCount:
        values.length - filledValues.length,
      filledCount: filledValues.length,
    };
  });
}

// ==========================================
// SHEET PROCESSING
// ==========================================

function buildSheet(
  fileName: string,
  sheetName: string,
  rawRows: string[][],
  requestedHeaderRow?: number,
  existingId?: string
): CatalogSheet {
  const warnings: string[] = [];

  // Ensure every imported value is a string
  const normalizedRows = rawRows.map((row) =>
    Array.from(row, (value) =>
      toSafeString(value)
    )
  );

  const headerRow =
    requestedHeaderRow ??
    detectHeaderRow(normalizedRows);

  if (
    !Number.isInteger(headerRow) ||
    headerRow < 1 ||
    headerRow >
      Math.max(normalizedRows.length, 1)
  ) {
    throw new Error("Invalid header row.");
  }

  const headerIndex = headerRow - 1;

  const originalHeaderRow =
    normalizedRows[headerIndex] ?? [];

  const columnCount = normalizedRows
    .slice(headerIndex)
    .reduce(
      (maximum, row) =>
        Math.max(maximum, row.length),
      0
    );

  const originalHeaders = Array.from(
    { length: columnCount },
    (_, index) =>
      toSafeString(originalHeaderRow[index])
  );

  const headers =
    createUniqueHeaders(originalHeaders);

  if (
    originalHeaders.some(
      (header) => !header.trim()
    )
  ) {
    warnings.push(
      "Some columns have empty headers. Temporary names were assigned."
    );
  }

  if (
    new Set(
      originalHeaders.map((header) =>
        header.trim().toLowerCase()
      )
    ).size !== originalHeaders.length
  ) {
    warnings.push(
      "Duplicate headers were detected and renamed internally."
    );
  }

  const rows: CatalogRow[] = [];
  const sourceRowNumbers: number[] = [];

  normalizedRows
    .slice(headerIndex + 1)
    .forEach((row, index) => {
      if (!hasContent(row)) return;

      const product = Object.fromEntries(
        headers.map((header, columnIndex) => [
          header,
          toSafeString(row[columnIndex]),
        ])
      ) as CatalogRow;

      rows.push(product);

      sourceRowNumbers.push(
        headerRow + index + 1
      );
    });

  if (headers.length === 0) {
    warnings.push("No columns found.");
  }

  if (rows.length === 0) {
    warnings.push("No data rows found.");
  }

  return {
    id: existingId ?? createId(),
    fileName,
    sheetName,
    headers,
    columns: analyzeColumns(
      headers,
      originalHeaders,
      rows
    ),
    rows,
    rawRows: normalizedRows,
    sourceRowNumbers,
    totalProducts: rows.length,
    headerRow,
    selected: true,
    warnings,
  };
}

// ==========================================
// CHANGE HEADER ROW
// ==========================================

export function changeHeaderRow(
  sheet: CatalogSheet,
  headerRow: number
): CatalogSheet {
  const updated = buildSheet(
    sheet.fileName,
    sheet.sheetName,
    sheet.rawRows,
    headerRow,
    sheet.id
  );

  return {
    ...updated,
    selected: sheet.selected,
  };
}

// ==========================================
// CSV IMPORT
// ==========================================

async function readCSV(
  file: File
): Promise<CatalogSheet[]> {
  const content = await file.text();

  const result = Papa.parse<string[]>(
    content.replace(/^\uFEFF/, ""),
    {
      skipEmptyLines: false,
      dynamicTyping: false,
    }
  );

  const fatalErrors = result.errors.filter(
    (error) =>
      error.code !== "UndetectableDelimiter"
  );

  if (fatalErrors.length > 0) {
    throw new Error(
      fatalErrors
        .map((error) => error.message)
        .join("; ")
    );
  }

  const rawRows = result.data.map((row) =>
    row.map((value) => toSafeString(value))
  );

  return [
    buildSheet(
      file.name,
      file.name.replace(/\.csv$/i, ""),
      rawRows
    ),
  ];
}

// ==========================================
// EXCEL IMPORT — ALL WORKSHEETS
// ==========================================

async function readExcel(
  file: File
): Promise<CatalogSheet[]> {
  const workbook = new ExcelJS.Workbook();

  const buffer = await file.arrayBuffer();

  await workbook.xlsx.load(buffer);

  if (workbook.worksheets.length === 0) {
    throw new Error("No worksheets found.");
  }

  return workbook.worksheets.map(
    (worksheet) => {
      const rawRows: string[][] = [];

      let hasFormulaWithoutResult = false;
      let hasUnsafeNumericValue = false;
      let hasExcelError = false;

      for (
        let rowNumber = 1;
        rowNumber <= worksheet.rowCount;
        rowNumber++
      ) {
        const row =
          worksheet.getRow(rowNumber);

        const values: string[] = [];

        for (
          let columnIndex = 1;
          columnIndex <= row.cellCount;
          columnIndex++
        ) {
          const cell =
            row.getCell(columnIndex);

          const cellValue = cell.value;

          if (
            typeof cellValue === "number" &&
            Number.isInteger(cellValue) &&
            !Number.isSafeInteger(cellValue)
          ) {
            hasUnsafeNumericValue = true;
          }

          if (
            cellValue &&
            typeof cellValue === "object"
          ) {
            const data =
              cellValue as unknown as Record<
                string,
                unknown
              >;

            if (
              (
                "formula" in data ||
                "sharedFormula" in data
              ) &&
              (
                data.result === undefined ||
                data.result === null
              )
            ) {
              hasFormulaWithoutResult = true;
            }

            if ("error" in data) {
              hasExcelError = true;
            }
          }

          values.push(readExcelCell(cell));
        }

        rawRows.push(values);
      }

      const sheet = buildSheet(
        file.name,
        worksheet.name,
        rawRows
      );

      if (hasFormulaWithoutResult) {
        sheet.warnings.push(
          "Some Excel formulas have no cached result. Recalculate and save the workbook in Excel before importing."
        );
      }

      if (hasUnsafeNumericValue) {
        sheet.warnings.push(
          "Some numeric values exceed JavaScript safe integer precision. Store long identifiers as text in Excel."
        );
      }

      if (hasExcelError) {
        sheet.warnings.push(
          "Some cells contain Excel error values."
        );
      }

      if (worksheet.state !== "visible") {
        sheet.selected = false;

        sheet.warnings.push(
          "This worksheet is hidden in the source workbook."
        );
      }

      return sheet;
    }
  );
}

// ==========================================
// IMPORT SINGLE FILE
// ==========================================

export async function importCatalogFile(
  file: File
): Promise<CatalogFile> {
  const extension =
    file.name
      .split(".")
      .pop()
      ?.toLowerCase() ?? "";

  let sheets: CatalogSheet[];

  if (extension === "csv") {
    sheets = await readCSV(file);
  } else if (extension === "xlsx") {
    sheets = await readExcel(file);
  } else {
    throw new Error(
      "Only XLSX and CSV files are supported."
    );
  }

  return {
    id: createId(),
    fileName: file.name,
    fileSize: file.size,
    extension,
    importedAt: new Date().toISOString(),
    sheets,
    totalSheets: sheets.length,
    totalRows: sheets.reduce(
      (total, sheet) =>
        total + sheet.totalProducts,
      0
    ),
  };
}

// ==========================================
// MULTIPLE FILE IMPORT
// ==========================================

export async function importCatalogFiles(
  files: File[] | FileList
): Promise<CatalogWorkspace> {
  const importedFiles: CatalogFile[] = [];

  const errors: CatalogWorkspace["errors"] =
    [];

  for (const file of Array.from(files)) {
    try {
      const result =
        await importCatalogFile(file);

      importedFiles.push(result);
    } catch (error) {
      errors.push({
        fileName: file.name,
        message:
          error instanceof Error
            ? error.message
            : "Unable to import file.",
      });
    }
  }

  const sheets = importedFiles.flatMap(
    (file) => file.sheets
  );

  return {
    files: importedFiles,
    sheets,
    totalFiles: importedFiles.length,
    totalSheets: sheets.length,
    totalRows: sheets.reduce(
      (total, sheet) =>
        total + sheet.totalProducts,
      0
    ),
    errors,
  };
}

// ==========================================
// SHEET SELECTION
// ==========================================

export function getSelectedSheets(
  workspace: CatalogWorkspace
): CatalogSheet[] {
  return workspace.sheets.filter(
    (sheet) => sheet.selected
  );
}

// ==========================================
// LEGACY COMPATIBILITY
// ==========================================

export function sheetToCatalog(
  sheet: CatalogSheet
): CatalogImportResult {
  return {
    fileName: sheet.fileName,
    headers: [...sheet.headers],
    rows: sheet.rows.map((row) => ({
      ...row,
    })),
    totalProducts: sheet.totalProducts,
  };
}

export async function importCatalog(
  file: File
): Promise<CatalogImportResult> {
  const result =
    await importCatalogFile(file);

  const sheet =
    result.sheets.find(
      (item) =>
        item.headers.length > 0 &&
        item.totalProducts > 0
    ) ?? result.sheets[0];

  if (!sheet || sheet.headers.length === 0) {
    throw new Error(
      "No valid worksheet found."
    );
  }

  return sheetToCatalog(sheet);
}
