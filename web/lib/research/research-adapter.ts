import type {
  CatalogSheet,
  CatalogRow,
} from "../catalog-import";

import {
  getAvailableFields,
  getMappedValue,
  type FieldDefinition,
  type MappingResult,
} from "../column-mapping";

import type {
  ResearchProduct,
  ResearchField,
} from "./types";

export interface ResearchColumn {
  columnId: string;
  fieldId: string;
  sourceColumn: string;
  label: string;
  group: string;
  language: "en" | "ar" | "neutral";
  dataType: string;
  required: boolean;
  custom: boolean;
  mapped: boolean;
  filledCount: number;
  emptyCount: number;
}

export interface ResearchCatalogProduct
  extends ResearchProduct {
  fileName: string;
  sheetName: string;
  rowIndex: number;
  sourceRowNumber: number;
  searchable: boolean;
  missingFields: number;
  completedFields: number;
  originalRow: CatalogRow;
}

export interface ResearchCatalog {
  products: ResearchCatalogProduct[];
  columns: ResearchColumn[];
  totalProducts: number;
  searchableProducts: number;
  missingIdentity: number;
  conflicts: string[];
}

export function getResearchColumns(
  sheet: CatalogSheet,
  mapping: MappingResult | undefined,
  customFields: FieldDefinition[] = []
): ResearchColumn[] {
  const fields = getAvailableFields(customFields);

  return (mapping?.mappings ?? [])
    .filter((item) => item.enabled)
    .map((item) => {
      const definition = fields.find(
        (field) => field.id === item.fieldId
      );

      const column = sheet.columns.find(
        (column) => column.id === item.columnId
      );

      return {
        columnId: item.columnId,
        fieldId:
          item.fieldId ??
          `unmapped-${item.columnId}`,
        sourceColumn: item.sourceColumn,
        label:
          definition?.label ??
          item.sourceColumn,
        group: definition?.group ?? "custom",
        language:
          definition?.language ?? "neutral",
        dataType:
          definition?.dataType ?? "text",
        required: definition?.required ?? false,
        custom: definition?.custom ?? !definition,
        mapped: item.fieldId !== null,
        filledCount: column?.filledCount ?? 0,
        emptyCount: column?.emptyCount ?? 0,
      };
    });
}

export function buildResearchCatalog(
  sheets: CatalogSheet[],
  mappings: Record<string, MappingResult>,
  customFields: FieldDefinition[] = [],
  selectedOnly = true
): ResearchCatalog {
  const products: ResearchCatalogProduct[] = [];
  const columns: ResearchColumn[] = [];
  const conflicts: string[] = [];

  for (const sheet of sheets) {
    if (selectedOnly && !sheet.selected) {
      continue;
    }

    const mapping = mappings[sheet.id];

    if (!mapping) continue;

    if (mapping.conflicts.length) {
      conflicts.push(
        `${sheet.fileName} / ${sheet.sheetName}: ${
          mapping.conflicts.join(", ")
        }`
      );

      continue;
    }

    const sheetColumns = getResearchColumns(
      sheet,
      mapping,
      customFields
    );

    columns.push(...sheetColumns);

    sheet.rows.forEach((row, rowIndex) => {
      const value = (fieldId: string) =>
        getMappedValue(
          row,
          mapping.mappings,
          fieldId
        ).trim();

      const barcode = value("barcode");
      const itemId = value("itemId");
      const sku = value("sku");
      const brand = value("brand");

      const name =
        value("englishName") ||
        value("productName") ||
        value("arabicName");

      const category =
        value("category") ||
        [
          value("categoryL1"),
          value("categoryL2"),
          value("categoryL3"),
          value("categoryL4"),
        ].filter(Boolean).join("/");

      const fields: ResearchField[] =
        sheetColumns.map((column) => ({
          id: column.fieldId,
          name: column.label,
          currentValue:
            row[column.sourceColumn] ?? "",
          language:
            column.language === "neutral"
              ? undefined
              : column.language,
          required: column.required,
        }));

      const sourceRowNumber =
        sheet.sourceRowNumbers[rowIndex] ??
        sheet.headerRow + rowIndex + 1;

      products.push({
        id: JSON.stringify([
          sheet.id,
          rowIndex,
        ]),
        itemId,
        sku,
        barcode,
        name,
        brand,
        category,
        sheetId: sheet.id,
        rowNumber: rowIndex + 1,
        rowIndex,
        sourceRowNumber,
        fileName: sheet.fileName,
        sheetName: sheet.sheetName,
        searchable: Boolean(barcode || name),
        missingFields: fields.filter(
          (field) => !field.currentValue.trim()
        ).length,
        completedFields: fields.filter(
          (field) => field.currentValue.trim()
        ).length,
        originalRow: { ...row },
        fields,
      });
    });
  }

  return {
    products,
    columns,
    totalProducts: products.length,
    searchableProducts: products.filter(
      (product) => product.searchable
    ).length,
    missingIdentity: products.filter(
      (product) => !product.searchable
    ).length,
    conflicts,
  };
}

export function prepareResearchProduct(
  product: ResearchCatalogProduct,
  targetFields: string[]
): ResearchProduct {
  const selected = new Set(targetFields);

  return {
    id: product.id,
    itemId: product.itemId,
    sku: product.sku,
    barcode: product.barcode,
    name: product.name,
    brand: product.brand,
    category: product.category,
    sheetId: product.sheetId,
    rowNumber: product.rowNumber,
    fields: product.fields.filter(
      (field) => selected.has(field.id)
    ),
  };
}
