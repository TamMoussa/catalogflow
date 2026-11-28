
import type { CatalogSheet } from "./catalog-import";

import type {
  MappingResult,
  FieldDefinition,
} from "./column-mapping";

// ==========================================
// CATALOGFLOW — DYNAMIC AUDIT ENGINE V2
// ==========================================

export type AuditSeverity = "critical" | "warning";

export type RuleType =
  | "required"
  | "unique"
  | "barcode"
  | "whitespace"
  | "units"
  | "language"
  | "htmlList"
  | "url"
  | "number"
  | "minLength"
  | "maxLength"
  | "forbiddenWords"
  | "allowedValues"
  | "categoryDepth";

export interface RuleParameters {
  min?: number;
  max?: number;
  words?: string[];
  values?: string[];
  language?: "en" | "ar";
}

export interface AuditRule {
  id: string;
  fieldId: string;
  name: string;
  type: RuleType;
  severity: AuditSeverity;
  enabled: boolean;
  parameters: RuleParameters;
}

export interface GuidelineProfile {
  id: string;
  name: string;
  description: string;
  rules: AuditRule[];
}

export interface AuditIssue {
  rowNumber: number;
  sourceRowNumber: number;
  sheetId: string;
  sheetName: string;
  fileName: string;
  sourceColumn: string;
  fieldId: string;
  ruleId: string;
  itemId: string;
  barcode: string;
  productName: string;
  field: string;
  type: string;
  severity: AuditSeverity;
  message: string;
  currentValue: string;
  suggestedValue: string;
}

export interface CatalogAuditResult {
  totalProducts: number;
  validatedProducts: number;
  productsWithIssues: number;
  totalIssues: number;
  criticalIssues: number;
  warningIssues: number;
  qualityScore: number;
  completeness: number;
  coverage: number;
  hasChecks: boolean;
  appliedRules: number;
  skippedRules: number;
  issues: AuditIssue[];
  missingColumns: string[];
}

export interface AuditOptions {
  profile?: GuidelineProfile;
  customFields?: FieldDefinition[];
}

// ==========================================
// RULE FACTORY
// ==========================================

export function createAuditRule(
  fieldId: string,
  name: string,
  type: RuleType,
  severity: AuditSeverity = "warning",
  parameters: RuleParameters = {}
): AuditRule {
  return {
    id: `rule-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`,
    fieldId,
    name,
    type,
    severity,
    enabled: true,
    parameters,
  };
}

function defaultRule(
  fieldId: string,
  name: string,
  type: RuleType,
  severity: AuditSeverity = "warning",
  parameters: RuleParameters = {}
): AuditRule {
  return {
    id: `${fieldId}-${type}`,
    fieldId,
    name,
    type,
    severity,
    enabled: true,
    parameters,
  };
}

// ==========================================
// GUIDELINE PROFILES
// ==========================================

const identityRules: AuditRule[] = [
  defaultRule(
    "itemId",
    "Item ID is required",
    "required",
    "critical"
  ),
  defaultRule(
    "itemId",
    "Unique Item ID",
    "unique",
    "critical"
  ),
  defaultRule(
    "barcode",
    "Barcode is required",
    "required",
    "critical"
  ),
  defaultRule(
    "barcode",
    "Valid GTIN barcode",
    "barcode",
    "critical"
  ),
  defaultRule(
    "barcode",
    "Duplicate barcode detection",
    "unique"
  ),
];

const englishRules: AuditRule[] = [
  defaultRule(
    "englishName",
    "English product name is required",
    "required",
    "critical"
  ),
  defaultRule(
    "englishName",
    "English name language",
    "language",
    "warning",
    { language: "en" }
  ),
  defaultRule(
    "englishName",
    "English name spacing",
    "whitespace"
  ),
  defaultRule(
    "englishName",
    "Standard measurement units",
    "units"
  ),
];

const arabicRules: AuditRule[] = [
  defaultRule(
    "arabicName",
    "Arabic product name is required",
    "required"
  ),
  defaultRule(
    "arabicName",
    "Arabic name language",
    "language",
    "warning",
    { language: "ar" }
  ),
  defaultRule(
    "arabicName",
    "Arabic name spacing",
    "whitespace"
  ),
];

const descriptionRules: AuditRule[] = [
  defaultRule(
    "description",
    "Product description is required",
    "required"
  ),
];

export const GUIDELINE_PROFILES: GuidelineProfile[] = [
  {
    id: "myaster-general",
    name: "MyAster — General Catalog",
    description:
      "General bilingual product catalog validation.",
    rules: [
      ...identityRules,
      ...englishRules,
      ...arabicRules,
      ...descriptionRules,
    ],
  },
  {
    id: "english-catalog",
    name: "English Product Catalog",
    description:
      "Validation for English-only product sheets.",
    rules: [
      ...identityRules,
      ...englishRules,
      ...descriptionRules,
    ],
  },
  {
    id: "arabic-catalog",
    name: "Arabic Product Catalog",
    description:
      "Validation for Arabic-only product sheets.",
    rules: [
      ...identityRules,
      ...arabicRules,
    ],
  },
  {
    id: "identity-only",
    name: "Product Identity & Barcode",
    description:
      "Item ID, barcode and duplicate validation.",
    rules: [...identityRules],
  },
  {
    id: "custom",
    name: "Custom Guideline",
    description:
      "Build your own validation rules from scratch.",
    rules: [],
  },
];

// ==========================================
// VALIDATION UTILITIES
// ==========================================

export function isValidBarcode(
  barcode: string
): boolean {
  const value = barcode.trim();

  if (!/^\d+$/.test(value)) return false;

  if (![8, 12, 13, 14].includes(value.length)) {
    return false;
  }

  const digits = value.split("").map(Number);
  const checkDigit = digits.pop();

  const sum = digits
    .reverse()
    .reduce(
      (total, digit, index) =>
        total + digit * (index % 2 === 0 ? 3 : 1),
      0
    );

  return (10 - (sum % 10)) % 10 === checkDigit;
}

export function standardizeUnits(
  value: string
): string {
  const units: Record<string, string> = {
    ml: "mL",
    l: "L",
    g: "g",
    gm: "g",
    gms: "g",
    kg: "kg",
    mg: "mg",
    mcg: "mcg",
    lb: "lb",
    lbs: "lb",
    oz: "oz",
  };

  return value.replace(
    /(\d+(?:\.\d+)?)\s*(mcg|gms|lbs|ml|kg|mg|gm|lb|oz|g|l)\b/gi,
    (_, amount: string, unit: string) =>
      `${amount} ${units[unit.toLowerCase()]}`
  );
}

function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
    .replace(/\u00a0/g, " ")
    .trim();
}

function normalizeWhitespace(
  value: string
): string {
  return value.trim().replace(/\s+/g, " ");
}

function percentage(
  numerator: number,
  denominator: number
): number {
  if (!denominator) return 0;

  return Math.round(
    (numerator / denominator) * 100
  );
}

function validURL(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "http:" ||
      url.protocol === "https:"
    );
  } catch {
    return false;
  }
}

function validHTMLList(value: string): boolean {
  return /^\s*<ul>\s*(?:<li>[\s\S]*?<\/li>\s*)+<\/ul>\s*$/i.test(
    value
  );
}

interface RuleFailure {
  message: string;
  suggestedValue?: string;
}

// ==========================================
// RULE EVALUATION
// ==========================================

function evaluateRule(
  rule: AuditRule,
  value: string,
  duplicateCount: number
): RuleFailure | null {
  const text = plainText(value);
  const trimmed = value.trim();
  const params = rule.parameters ?? {};

  if (rule.type === "required") {
    return text
      ? null
      : {
          message: `${rule.name}: value is missing.`,
        };
  }

  // Optional empty fields are handled by required rules.
  if (!text) return null;

  switch (rule.type) {
    case "unique":
      return duplicateCount > 1
        ? {
            message:
              "Value appears more than once in this worksheet.",
          }
        : null;

    case "barcode":
      return isValidBarcode(trimmed)
        ? null
        : {
            message:
              "Invalid GTIN length or check digit.",
          };

    case "whitespace": {
      const cleaned = normalizeWhitespace(value);

      return cleaned !== value
        ? {
            message:
              "Unnecessary whitespace detected.",
            suggestedValue: cleaned,
          }
        : null;
    }

    case "units": {
      const standardized = standardizeUnits(
        normalizeWhitespace(value)
      );

      return standardized !==
        normalizeWhitespace(value)
        ? {
            message:
              "Measurement units need standardization.",
            suggestedValue: standardized,
          }
        : null;
    }

    case "language": {
      const containsArabic =
        /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/.test(
          text
        );

      if (
        params.language === "ar" &&
        !containsArabic
      ) {
        return {
          message:
            "Expected Arabic text. Review translation.",
        };
      }

      if (
        params.language === "en" &&
        (containsArabic || !/[a-z]/i.test(text))
      ) {
        return {
          message:
            "Expected English text. Review language.",
        };
      }

      return null;
    }

    case "htmlList":
      return validHTMLList(value)
        ? null
        : {
            message:
              "Expected an HTML unordered list using <ul> and <li>.",
          };

    case "url":
      return validURL(trimmed)
        ? null
        : {
            message: "Invalid HTTP or HTTPS URL.",
          };

    case "number": {
      const number = Number(trimmed);

      if (!Number.isFinite(number)) {
        return {
          message: "Expected a numeric value.",
        };
      }

      if (
        params.min !== undefined &&
        number < params.min
      ) {
        return {
          message:
            `Value must be at least ${params.min}.`,
        };
      }

      if (
        params.max !== undefined &&
        number > params.max
      ) {
        return {
          message:
            `Value must not exceed ${params.max}.`,
        };
      }

      return null;
    }

    case "minLength":
      return text.length < (params.min ?? 0)
        ? {
            message:
              `Content is shorter than ${params.min} characters.`,
          }
        : null;

    case "maxLength":
      return text.length >
        (params.max ?? Infinity)
        ? {
            message:
              `Content exceeds ${params.max} characters.`,
          }
        : null;

    case "forbiddenWords": {
      const matched = (params.words ?? []).filter(
        (word) =>
          word.trim() &&
          text.toLowerCase().includes(
            word.toLowerCase()
          )
      );

      return matched.length
        ? {
            message:
              `Review forbidden terms: ${matched.join(", ")}.`,
          }
        : null;
    }

    case "allowedValues": {
      const allowed = params.values ?? [];

      const match = allowed.find(
        (item) =>
          item.toLowerCase() ===
          trimmed.toLowerCase()
      );

      if (match === undefined) {
        return {
          message:
            `Value is not in the allowed list: ${allowed.join(", ")}.`,
        };
      }

      return match !== value
        ? {
            message:
              "Value requires standard formatting.",
            suggestedValue: match,
          }
        : null;
    }

    case "categoryDepth": {
      const levels = trimmed
        .split("/")
        .map((level) => level.trim());

      if (levels.some((level) => !level)) {
        return {
          message:
            "Category path contains an empty level.",
        };
      }

      return levels.length > (params.max ?? 3)
        ? {
            message:
              `Category exceeds ${params.max ?? 3} levels.`,
          }
        : null;
    }

    default:
      return null;
  }
}

// ==========================================
// MAIN DYNAMIC AUDIT ENGINE
// ==========================================

export function auditSheet(
  sheet: CatalogSheet,
  mapping: MappingResult,
  options: AuditOptions = {}
): CatalogAuditResult {
  const profile =
    options.profile ?? GUIDELINE_PROFILES[0];

  const issues: AuditIssue[] = [];
  const affectedRows = new Set<number>();
  const missingColumns = new Set<string>();

  const fieldLabels: Record<string, string> = {
    itemId: "Item ID",
    barcode: "Barcode",
    englishName: "English Name",
    arabicName: "Arabic Name",
    description: "Description",
  };

  for (const field of options.customFields ?? []) {
    fieldLabels[field.id] = field.label;
  }

  const mappedColumns = mapping.mappings.filter(
    (column) =>
      column.enabled &&
      Boolean(column.fieldId)
  );

  const auditColumns = mappedColumns.filter(
    (column) => column.auditEnabled
  );

  function findMappedColumn(fieldId: string) {
    return mappedColumns.find(
      (column) => column.fieldId === fieldId
    );
  }

  const enabledRules = profile.rules.filter(
    (rule) => rule.enabled
  );

  const activeRules = enabledRules.flatMap(
    (rule) => {
      const column = auditColumns.find(
        (item) => item.fieldId === rule.fieldId
      );

      if (!column) {
        if (
          rule.type === "required" &&
          !findMappedColumn(rule.fieldId)
        ) {
          missingColumns.add(
            fieldLabels[rule.fieldId] ??
              rule.fieldId
          );
        }

        return [];
      }

      return [{ rule, column }];
    }
  );

  // Count duplicate values independently per column.

  const duplicateMaps = new Map<
    string,
    Map<string, number>
  >();

  for (const { rule, column } of activeRules) {
    if (rule.type !== "unique") continue;

    const counts = new Map<string, number>();

    for (const row of sheet.rows) {
      const value = String(
        row[column.sourceColumn] ?? ""
      ).trim();

      if (!value) continue;

      counts.set(
        value,
        (counts.get(value) ?? 0) + 1
      );
    }

    duplicateMaps.set(
      column.sourceColumn,
      counts
    );
  }

  let filledRequiredCells = 0;

  const requiredRules = activeRules.filter(
    ({ rule }) => rule.type === "required"
  );

  const requiredFields = new Set(
    requiredRules.map(
      ({ column }) => column.sourceColumn
    )
  );

  // Validate every imported data row.

  sheet.rows.forEach((row, index) => {
    function getField(fieldId: string): string {
      const column = findMappedColumn(fieldId);

      return column
        ? String(row[column.sourceColumn] ?? "")
        : "";
    }

    const itemId = getField("itemId").trim();
    const barcode = getField("barcode").trim();

    const productName =
      getField("englishName") ||
      getField("arabicName");

    for (const sourceColumn of requiredFields) {
      if (
        plainText(
          String(row[sourceColumn] ?? "")
        )
      ) {
        filledRequiredCells++;
      }
    }

    for (const { rule, column } of activeRules) {
      const value = String(
        row[column.sourceColumn] ?? ""
      );

      const duplicateCount =
        duplicateMaps
          .get(column.sourceColumn)
          ?.get(value.trim()) ?? 0;

      const failure = evaluateRule(
        rule,
        value,
        duplicateCount
      );

      if (!failure) continue;

      affectedRows.add(index);

      issues.push({
        rowNumber: index + 1,

        sourceRowNumber:
          sheet.sourceRowNumbers[index] ??
          sheet.headerRow + index + 1,

        sheetId: sheet.id,
        sheetName: sheet.sheetName,
        fileName: sheet.fileName,

        sourceColumn: column.sourceColumn,

        fieldId: rule.fieldId,
        ruleId: rule.id,

        itemId,
        barcode,
        productName,

        field:
          fieldLabels[rule.fieldId] ??
          column.sourceColumn,

        type: rule.type,
        severity: rule.severity,

        message: failure.message,
        currentValue: value,

        suggestedValue:
          failure.suggestedValue ?? "",
      });
    }
  });

  // ========================================
  // QUALITY METRICS
  // ========================================

  const totalProducts = sheet.rows.length;

  const hasChecks = activeRules.length > 0;

  const validatedProducts = hasChecks
    ? totalProducts - affectedRows.size
    : 0;

  const qualityScore = percentage(
    validatedProducts,
    totalProducts
  );

  const completeness = percentage(
    filledRequiredCells,
    totalProducts *
      (
        requiredFields.size +
        missingColumns.size
      )
  );

  const coverage = percentage(
    activeRules.length,
    enabledRules.length
  );

  const criticalIssues = issues.filter(
    (issue) => issue.severity === "critical"
  ).length;

  const warningIssues = issues.filter(
    (issue) => issue.severity === "warning"
  ).length;

  return {
    totalProducts,
    validatedProducts,
    productsWithIssues: affectedRows.size,

    totalIssues: issues.length,
    criticalIssues,
    warningIssues,

    qualityScore,
    completeness,
    coverage,
    hasChecks,

    appliedRules: activeRules.length,

    skippedRules:
      enabledRules.length - activeRules.length,

    issues,
    missingColumns: [...missingColumns],
  };
}
