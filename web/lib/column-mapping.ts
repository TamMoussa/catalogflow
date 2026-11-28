
import {
  normalizeHeader,
  type CatalogSheet,
  type CatalogRow,
} from "./catalog-import";

// ==========================================
// CATALOGFLOW — INTELLIGENT COLUMN MAPPING
// ==========================================

export type FieldLanguage =
  | "en"
  | "ar"
  | "neutral";

export type FieldDataType =
  | "text"
  | "identifier"
  | "number"
  | "currency"
  | "html"
  | "url"
  | "category"
  | "attribute";

export type FieldGroup =
  | "identity"
  | "naming"
  | "content"
  | "classification"
  | "attributes"
  | "pricing"
  | "media"
  | "seo"
  | "custom";

export interface FieldDefinition {
  id: string;
  label: string;
  group: FieldGroup;
  language: FieldLanguage;
  dataType: FieldDataType;
  aliases: string[];
  required: boolean;
  auditable: boolean;
  custom?: boolean;
}

export interface ColumnMapping {
  columnId: string;
  sourceColumn: string;
  fieldId: string | null;
  confidence: number;
  method: "exact" | "alias" | "inferred" | "manual" | "unmapped";
  enabled: boolean;
  auditEnabled: boolean;
}

export interface MappingTemplate {
  id: string;
  name: string;
  createdAt: string;
  mappings: {
    sourceColumn: string;
    fieldId: string | null;
    enabled: boolean;
    auditEnabled: boolean;
  }[];
  customFields: FieldDefinition[];
}

export interface MappingResult {
  sheetId: string;
  mappings: ColumnMapping[];
  mappedCount: number;
  unmappedCount: number;
  totalColumns: number;
  conflicts: string[];
}

// ==========================================
// STANDARD FIELD FACTORY
// ==========================================

function field(
  id: string,
  label: string,
  group: FieldGroup,
  dataType: FieldDataType,
  aliases: string[],
  language: FieldLanguage = "neutral",
  required = false
): FieldDefinition {
  return {
    id,
    label,
    group,
    language,
    dataType,
    aliases,
    required,
    auditable: true,
  };
}

// ==========================================
// STANDARD PRODUCT FIELDS
// ==========================================

export const STANDARD_FIELDS: FieldDefinition[] = [
  // PRODUCT IDENTITY

  field(
    "itemId",
    "Item ID",
    "identity",
    "identifier",
    [
      "Item Code",
      "Item Number",
      "Product ID",
      "ID",
      "item:id",
      "رقم المنتج",
      "كود المنتج",
    ],
    "neutral",
    true
  ),

  field(
    "sku",
    "SKU",
    "identity",
    "identifier",
    [
      "SKU Code",
      "variant:sku",
      "Product SKU",
      "Stock Keeping Unit",
    ]
  ),

  field(
    "barcode",
    "Barcode",
    "identity",
    "identifier",
    [
      "variant:barcode",
      "EAN",
      "EAN13",
      "GTIN",
      "UPC",
      "Product Barcode",
      "Bar Code",
      "الباركود",
      "باركود",
    ],
    "neutral",
    true
  ),

  field(
    "brand",
    "Brand",
    "identity",
    "text",
    [
      "Brand Name",
      "Manufacturer Brand",
      "Product Brand",
      "brand:name",
      "العلامة التجارية",
      "البراند",
    ]
  ),

  field(
    "manufacturer",
    "Manufacturer",
    "identity",
    "text",
    [
      "Manufacturer Name",
      "Manufacturing Company",
      "الشركة المصنعة",
    ]
  ),

  // PRODUCT NAMING

  field(
    "englishName",
    "English Name",
    "naming",
    "text",
    [
      "New EN Name",
      "EN Name",
      "Product Name EN",
      "Name EN",
      "English Product Name",
      "Name (English)",
      "name:en",
      "Product Title EN",
    ],
    "en",
    true
  ),

  field(
    "arabicName",
    "Arabic Name",
    "naming",
    "text",
    [
      "New AR Name",
      "AR Name",
      "Product Name AR",
      "Name AR",
      "Arabic Product Name",
      "Name (Arabic)",
      "name:ar",
      "اسم المنتج بالعربي",
      "الاسم العربي",
      "اسم المنتج بالعربية",
    ],
    "ar"
  ),

  field(
    "productName",
    "Product Name — Language Unspecified",
    "naming",
    "text",
    [
      "Name",
      "Product Name",
      "Product Title",
      "Title",
      "اسم المنتج",
    ]
  ),

  field(
    "variantNameEn",
    "English Variant Name",
    "naming",
    "text",
    [
      "Variant Name EN",
      "EN Variant Name",
      "variant:name:en",
      "English Variant",
    ],
    "en"
  ),

  field(
    "variantNameAr",
    "Arabic Variant Name",
    "naming",
    "text",
    [
      "Variant Name AR",
      "AR Variant Name",
      "variant:name:ar",
      "Arabic Variant",
      "اسم المتغير بالعربي",
    ],
    "ar"
  ),

  field(
    "variantName",
    "Variant Name — Language Unspecified",
    "naming",
    "text",
    [
      "Variant Name",
      "variant:name",
      "Variant",
    ]
  ),

  // ENGLISH CONTENT

  field(
    "shortDescriptionEn",
    "English Short Description",
    "content",
    "html",
    [
      "Short Description EN",
      "EN Short Description",
      "variant:shortDescription:en",
      "English Short Description",
    ],
    "en"
  ),

  field(
    "descriptionEn",
    "English Description",
    "content",
    "html",
    [
      "EN Description",
      "New EN Description",
      "Description EN",
      "description:en",
      "English Product Description",
    ],
    "en"
  ),

  field(
    "benefitsEn",
    "English Benefits",
    "content",
    "html",
    [
      "Benefits EN",
      "EN Benefits",
      "variant:benefits:en",
      "English Benefits",
    ],
    "en"
  ),

  field(
    "howToUseEn",
    "English How to Use",
    "content",
    "html",
    [
      "How To Use EN",
      "EN How To Use",
      "Usage EN",
      "variant:howToUse:en",
      "Directions EN",
    ],
    "en"
  ),

  // ARABIC CONTENT

  field(
    "shortDescriptionAr",
    "Arabic Short Description",
    "content",
    "html",
    [
      "Short Description AR",
      "AR Short Description",
      "variant:shortDescription:ar",
      "الوصف المختصر",
    ],
    "ar"
  ),

  field(
    "descriptionAr",
    "Arabic Description",
    "content",
    "html",
    [
      "AR Description",
      "New AR Description",
      "Description AR",
      "description:ar",
      "الوصف العربي",
      "تفاصيل المنتج بالعربي",
    ],
    "ar"
  ),

  field(
    "benefitsAr",
    "Arabic Benefits",
    "content",
    "html",
    [
      "Benefits AR",
      "AR Benefits",
      "variant:benefits:ar",
      "الفوائد",
      "فوائد المنتج",
    ],
    "ar"
  ),

  field(
    "howToUseAr",
    "Arabic How to Use",
    "content",
    "html",
    [
      "How To Use AR",
      "AR How To Use",
      "variant:howToUse:ar",
      "طريقة الاستخدام",
      "كيفية الاستخدام",
    ],
    "ar"
  ),

  // LANGUAGE-UNSPECIFIED CONTENT

  field(
    "shortDescription",
    "Short Description",
    "content",
    "html",
    [
      "variant:shortDescription",
      "Short Desc",
      "Product Summary",
    ]
  ),

  field(
    "description",
    "Description",
    "content",
    "html",
    [
      "Product Description",
      "Long Description",
      "Full Description",
      "الوصف",
    ]
  ),

  field(
    "benefits",
    "Benefits",
    "content",
    "html",
    [
      "variant:benefits",
      "Product Benefits",
      "Key Benefits",
    ]
  ),

  field(
    "howToUse",
    "How to Use",
    "content",
    "html",
    [
      "variant:howToUse",
      "Usage",
      "Directions",
      "Instructions",
      "Usage Instructions",
    ]
  ),

  field(
    "ingredients",
    "Ingredients",
    "content",
    "html",
    [
      "Composition",
      "Active Ingredients",
      "Product Ingredients",
      "المكونات",
      "التركيبة",
    ]
  ),

  field(
    "warnings",
    "Warnings",
    "content",
    "html",
    [
      "Precautions",
      "Safety Information",
      "Contraindications",
      "التحذيرات",
      "الاحتياطات",
    ]
  ),

  field(
    "nutritionFacts",
    "Nutrition Facts",
    "content",
    "html",
    [
      "Nutritional Information",
      "Supplement Facts",
      "Nutrition Information",
      "القيم الغذائية",
    ]
  ),

  field(
    "accessories",
    "Accessories",
    "content",
    "html",
    [
      "Included Accessories",
      "Package Contents",
      "What's Included",
      "Box Contents",
      "الملحقات",
      "محتويات العبوة",
    ]
  ),

  // CLASSIFICATION

  field(
    "category",
    "Category",
    "classification",
    "category",
    [
      "Product Category",
      "Category Name",
      "Category Path",
      "Category Tree",
      "التصنيف",
      "الفئة",
    ]
  ),

  field(
    "categoryL1",
    "Category Level 1",
    "classification",
    "category",
    ["L1", "Category L1", "Main Category"]
  ),

  field(
    "categoryL2",
    "Category Level 2",
    "classification",
    "category",
    ["L2", "Category L2", "Subcategory"]
  ),

  field(
    "categoryL3",
    "Category Level 3",
    "classification",
    "category",
    ["L3", "Category L3", "Subcategory L3"]
  ),

  field(
    "categoryL4",
    "Category Level 4",
    "classification",
    "category",
    ["L4", "Category L4"]
  ),

  field(
    "categoryId",
    "Category ID",
    "classification",
    "identifier",
    ["Category Code", "category:id"]
  ),

  field(
    "facets",
    "Facets",
    "attributes",
    "attribute",
    [
      "Facet",
      "Product Facets",
      "variant:facets",
      "Filter Attributes",
    ]
  ),

  // PRODUCT ATTRIBUTES

  field(
    "size",
    "Size",
    "attributes",
    "text",
    ["Pack Size", "Product Size", "الحجم"]
  ),

  field(
    "weight",
    "Weight",
    "attributes",
    "text",
    ["Net Weight", "Product Weight", "الوزن"]
  ),

  field(
    "volume",
    "Volume",
    "attributes",
    "text",
    ["Capacity", "Net Volume", "السعة"]
  ),

  field(
    "flavor",
    "Flavor",
    "attributes",
    "text",
    ["Flavour", "Taste", "النكهة"]
  ),

  field(
    "color",
    "Color",
    "attributes",
    "text",
    ["Colour", "Product Color", "اللون"]
  ),

  field(
    "servings",
    "Servings",
    "attributes",
    "number",
    [
      "Number of Servings",
      "Servings Per Container",
      "عدد الحصص",
    ]
  ),

  field(
    "packQuantity",
    "Pack Quantity",
    "attributes",
    "number",
    [
      "Pack Count",
      "Units Per Pack",
      "عدد القطع",
    ]
  ),

  field(
    "countryOfOrigin",
    "Country of Origin",
    "attributes",
    "text",
    [
      "Origin",
      "Made In",
      "Manufacturing Country",
      "بلد المنشأ",
    ]
  ),

  field(
    "modelNumber",
    "Model Number",
    "attributes",
    "identifier",
    [
      "Model",
      "Model Code",
      "Device Model",
      "رقم الموديل",
    ]
  ),

  // PRICING

  field(
    "price",
    "Selling Price",
    "pricing",
    "currency",
    [
      "Price",
      "Retail Price",
      "Sale Price",
      "variant:price",
      "السعر",
    ]
  ),

  field(
    "originalPrice",
    "Original Price",
    "pricing",
    "currency",
    [
      "Regular Price",
      "List Price",
      "Price Before Discount",
    ]
  ),

  field(
    "competitorPrice",
    "Competitor Price",
    "pricing",
    "currency",
    ["External Price", "Market Price"]
  ),

  field(
    "competitorUrl",
    "Competitor URL",
    "pricing",
    "url",
    [
      "Competitor Link",
      "External Product Link",
    ]
  ),

  field(
    "currency",
    "Currency",
    "pricing",
    "text",
    ["Currency Code", "العملة"]
  ),

  // MEDIA

  field(
    "imageUrl",
    "Image URL",
    "media",
    "url",
    [
      "Product Image URL",
      "Image Link",
      "Main Image URL",
      "variant:imageUrl",
    ]
  ),

  field(
    "imageName",
    "Image File Name",
    "media",
    "text",
    [
      "Image Name",
      "Image Filename",
      "Image File",
    ]
  ),

  field(
    "productUrl",
    "Product URL",
    "media",
    "url",
    [
      "Product Link",
      "Website URL",
      "Product Page",
    ]
  ),

  // SEO

  field(
    "seoTitle",
    "SEO Title",
    "seo",
    "text",
    ["Meta Title", "Page Title"]
  ),

  field(
    "seoDescription",
    "SEO Description",
    "seo",
    "text",
    ["Meta Description"]
  ),

  field(
    "keywords",
    "Keywords",
    "seo",
    "text",
    ["SEO Keywords", "Search Keywords", "Tags"]
  ),
];

// ==========================================
// FIELD GROUP LABELS
// ==========================================

export const FIELD_GROUPS: Record<FieldGroup, string> = {
  identity: "Product Identity",
  naming: "Product Naming",
  content: "Product Content",
  classification: "Categories",
  attributes: "Facets & Attributes",
  pricing: "Pricing",
  media: "Images & Media",
  seo: "SEO",
  custom: "Custom Fields",
};

// ==========================================
// GET AVAILABLE FIELDS
// ==========================================

export function getAvailableFields(
  customFields: FieldDefinition[] = []
): FieldDefinition[] {
  return [...STANDARD_FIELDS, ...customFields];
}

export function getFieldDefinition(
  fieldId: string,
  customFields: FieldDefinition[] = []
): FieldDefinition | undefined {
  return getAvailableFields(customFields).find(
    (item) => item.id === fieldId
  );
}

// ==========================================
// CREATE CUSTOM FIELD
// ==========================================

export function createCustomField(
  label: string,
  dataType: FieldDataType = "text",
  language: FieldLanguage = "neutral",
  aliases: string[] = []
): FieldDefinition {
  const cleanLabel = label.trim();

  if (!cleanLabel) {
    throw new Error("Field name is required.");
  }

  return {
    id: `custom-${crypto.randomUUID()}`,
    label: cleanLabel,
    group: "custom",
    language,
    dataType,
    aliases,
    required: false,
    auditable: true,
    custom: true,
  };
}

// ==========================================
// SMART COLUMN DETECTION
// ==========================================

function detectField(
  columnName: string,
  sampleValues: string[],
  fields: FieldDefinition[]
): Pick<
  ColumnMapping,
  "fieldId" | "confidence" | "method"
> {
  const normalized = normalizeHeader(columnName);

  const exactMatches = fields.filter(
    (item) =>
      normalizeHeader(item.label) === normalized ||
      normalizeHeader(item.id) === normalized
  );

  if (exactMatches.length === 1) {
    return {
      fieldId: exactMatches[0].id,
      confidence: 100,
      method: "exact",
    };
  }

  if (exactMatches.length > 1) {
    return {
      fieldId: null,
      confidence: 0,
      method: "unmapped",
    };
  }

  const aliasMatches = fields.filter((item) =>
    item.aliases.some(
      (alias) => normalizeHeader(alias) === normalized
    )
  );

  if (aliasMatches.length === 1) {
    return {
      fieldId: aliasMatches[0].id,
      confidence: 95,
      method: "alias",
    };
  }

  if (aliasMatches.length > 1) {
    return {
      fieldId: null,
      confidence: 0,
      method: "unmapped",
    };
  }

  const samples = sampleValues
    .map((value) => value.trim())
    .filter(Boolean);

  const barcodeHint =
    /barcode|gtin|ean|upc|باركود/i.test(columnName);

  const looksLikeBarcode =
    samples.length >= 3 &&
    samples.every((value) =>
      /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)
    );

  if (barcodeHint && looksLikeBarcode) {
    return {
      fieldId: "barcode",
      confidence: 80,
      method: "inferred",
    };
  }

  return {
    fieldId: null,
    confidence: 0,
    method: "unmapped",
  };
}

// ==========================================
// GENERATE MAPPING SUMMARY
// ==========================================

export function summarizeMappings(
  sheetId: string,
  mappings: ColumnMapping[]
): MappingResult {
  const mapped = mappings.filter(
    (mapping) =>
      mapping.enabled && mapping.fieldId !== null
  );

  const fieldCounts = new Map<string, number>();

  mapped.forEach((mapping) => {
    const id = mapping.fieldId!;

    fieldCounts.set(
      id,
      (fieldCounts.get(id) ?? 0) + 1
    );
  });

  const conflicts = Array.from(fieldCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([fieldId]) => fieldId);

  return {
    sheetId,
    mappings,
    mappedCount: mapped.length,
    unmappedCount: mappings.length - mapped.length,
    totalColumns: mappings.length,
    conflicts,
  };
}

// ==========================================
// AUTO MAP ALL COLUMNS
// ==========================================

export function autoMapColumns(
  sheet: CatalogSheet,
  customFields: FieldDefinition[] = []
): MappingResult {
  const fields = getAvailableFields(customFields);

  const mappings: ColumnMapping[] =
    sheet.columns.map((column) => {
      const detected = detectField(
        column.name,
        column.sampleValues,
        fields
      );

      return {
        columnId: column.id,
        sourceColumn: column.name,
        ...detected,
        enabled: true,
        auditEnabled:
          detected.fieldId !== null &&
          detected.confidence >= 95,
      };
    });

  return summarizeMappings(sheet.id, mappings);
}

// ==========================================
// MANUAL COLUMN MAPPING
// ==========================================

export function updateColumnMapping(
  result: MappingResult,
  columnId: string,
  fieldId: string | null
): MappingResult {
  const mappings: ColumnMapping[] =
    result.mappings.map((mapping) =>
      mapping.columnId === columnId
        ? {
            ...mapping,
            fieldId,
            confidence: fieldId ? 100 : 0,
            method: fieldId ? "manual" : "unmapped",
            auditEnabled: fieldId !== null,
          }
        : mapping
    );

  return summarizeMappings(result.sheetId, mappings);
}

// ==========================================
// ENABLE / DISABLE COLUMN
// ==========================================

export function toggleColumn(
  result: MappingResult,
  columnId: string,
  enabled: boolean
): MappingResult {
  return summarizeMappings(
    result.sheetId,
    result.mappings.map((mapping) =>
      mapping.columnId === columnId
        ? { ...mapping, enabled }
        : mapping
    )
  );
}

// ==========================================
// ENABLE / DISABLE AUDIT
// ==========================================

export function toggleColumnAudit(
  result: MappingResult,
  columnId: string,
  auditEnabled: boolean
): MappingResult {
  return summarizeMappings(
    result.sheetId,
    result.mappings.map((mapping) =>
      mapping.columnId === columnId
        ? {
            ...mapping,
            auditEnabled:
              auditEnabled && mapping.fieldId !== null,
          }
        : mapping
    )
  );
}

// ==========================================
// GET MAPPED VALUE
// ==========================================

export function getMappedValue(
  row: CatalogRow,
  mappings: ColumnMapping[],
  fieldId: string
): string {
  const matches = mappings.filter(
    (mapping) =>
      mapping.enabled &&
      mapping.fieldId === fieldId
  );

  if (matches.length > 1) {
    throw new Error(
      `Multiple columns mapped to ${fieldId}.`
    );
  }

  const mapping = matches[0];

  return mapping
    ? row[mapping.sourceColumn] ?? ""
    : "";
}

// ==========================================
// CREATE NORMALIZED ROW
// ORIGINAL DATA REMAINS UNCHANGED
// ==========================================

export function normalizeCatalogRow(
  row: CatalogRow,
  mappings: ColumnMapping[]
): CatalogRow {
  const normalized: CatalogRow = Object.create(null);

  mappings.forEach((mapping) => {
    if (!mapping.enabled || !mapping.fieldId) return;

    if (
      Object.prototype.hasOwnProperty.call(
        normalized,
        mapping.fieldId
      )
    ) {
      throw new Error(
        `Mapping conflict: ${mapping.fieldId}`
      );
    }

    normalized[mapping.fieldId] =
      row[mapping.sourceColumn] ?? "";
  });

  return normalized;
}

// ==========================================
// GET ACTIVE AUDIT FIELDS
// ==========================================

export function getAuditFields(
  mappings: ColumnMapping[]
): string[] {
  return [
    ...new Set(
      mappings
        .filter(
          (mapping) =>
            mapping.enabled &&
            mapping.auditEnabled &&
            mapping.fieldId !== null
        )
        .map((mapping) => mapping.fieldId!)
    ),
  ];
}

// ==========================================
// CREATE MAPPING TEMPLATE
// ==========================================

export function createMappingTemplate(
  name: string,
  result: MappingResult,
  customFields: FieldDefinition[] = []
): MappingTemplate {
  if (!name.trim()) {
    throw new Error("Template name is required.");
  }

  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    createdAt: new Date().toISOString(),
    mappings: result.mappings.map((mapping) => ({
      sourceColumn: mapping.sourceColumn,
      fieldId: mapping.fieldId,
      enabled: mapping.enabled,
      auditEnabled: mapping.auditEnabled,
    })),
    customFields: customFields.map((item) => ({
      ...item,
      aliases: [...item.aliases],
    })),
  };
}

// ==========================================
// APPLY SAVED TEMPLATE
// ==========================================

export function applyMappingTemplate(
  sheet: CatalogSheet,
  template: MappingTemplate
): MappingResult {
  const initial = autoMapColumns(
    sheet,
    template.customFields
  );

  const validFieldIds = new Set(
    getAvailableFields(template.customFields)
      .map((item) => item.id)
  );

  const mappings: ColumnMapping[] =
    initial.mappings.map((mapping) => {
      const matches = template.mappings.filter(
        (saved) =>
          normalizeHeader(saved.sourceColumn) ===
          normalizeHeader(mapping.sourceColumn)
      );

      if (matches.length !== 1) return mapping;

      const saved = matches[0];

      if (
        saved.fieldId &&
        !validFieldIds.has(saved.fieldId)
      ) {
        return mapping;
      }

      return {
        ...mapping,
        fieldId: saved.fieldId,
        enabled: saved.enabled,
        auditEnabled:
          saved.auditEnabled &&
          saved.fieldId !== null,
        confidence: saved.fieldId ? 100 : 0,
        method: saved.fieldId ? "manual" : "unmapped",
      };
    });

  return summarizeMappings(sheet.id, mappings);
}

// ==========================================
// LOCAL TEMPLATE STORAGE
// ==========================================

const TEMPLATE_STORAGE_KEY =
  "catalogflow-mapping-templates-v1";

export function loadMappingTemplates(): MappingTemplate[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(
      TEMPLATE_STORAGE_KEY
    );

    if (!stored) return [];

    const parsed = JSON.parse(stored);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMappingTemplate(
  template: MappingTemplate
): void {
  if (typeof window === "undefined") return;

  const templates = loadMappingTemplates().filter(
    (item) => item.id !== template.id
  );

  templates.push(template);

  window.localStorage.setItem(
    TEMPLATE_STORAGE_KEY,
    JSON.stringify(templates)
  );
}

export function deleteMappingTemplate(
  templateId: string
): void {
  if (typeof window === "undefined") return;

  const templates = loadMappingTemplates().filter(
    (item) => item.id !== templateId
  );

  window.localStorage.setItem(
    TEMPLATE_STORAGE_KEY,
    JSON.stringify(templates)
  );
}
