
import ExcelJS from "exceljs";
import Papa from "papaparse";

export type CatalogRow = Record<string, string>;

export interface CatalogImportResult {
  fileName: string;
  headers: string[];
  rows: CatalogRow[];
  totalProducts: number;
}

export async function importCatalog(
  file: File
): Promise<CatalogImportResult> {
  const extension = file.name.split(".").pop()?.toLowerCase();

  let headers: string[] = [];
  let rows: CatalogRow[] = [];

  if (extension === "csv") {
    const content = await file.text();

    const result = Papa.parse<string[]>(content, {
      skipEmptyLines: "greedy",
    });

    if (result.errors.length > 0) {
      throw new Error("Unable to parse CSV file.");
    }

    headers = (result.data[0] ?? []).map(
      (value) => value.trim()
    );

    rows = result.data.slice(1).map((row) =>
      Object.fromEntries(
        headers.map((header, index) => [
          header,
          row[index] ?? "",
        ])
      )
    );
  } else if (extension === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const buffer = await file.arrayBuffer();

    await workbook.xlsx.load(buffer);

    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      throw new Error("No worksheet found.");
    }

    const headerRow = worksheet.getRow(1);

    for (let i = 1; i <= headerRow.cellCount; i++) {
      headers.push(headerRow.getCell(i).text.trim());
    }

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const product: CatalogRow = {};

      headers.forEach((header, index) => {
        product[header] = row.getCell(index + 1).text;
      });

      if (Object.values(product).some((v) => v.trim())) {
        rows.push(product);
      }
    });
  } else {
    throw new Error("Only XLSX and CSV files are supported.");
  }

  if (
    headers.length === 0 ||
    headers.some((header) => !header)
  ) {
    throw new Error("Missing column headers.");
  }

  if (new Set(headers).size !== headers.length) {
    throw new Error("Duplicate column headers.");
  }

  return {
    fileName: file.name,
    headers,
    rows,
    totalProducts: rows.length,
  };
}
