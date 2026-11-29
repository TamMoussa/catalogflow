// ==========================================
// CATALOGFLOW — RESEARCH TEXT CLEANER
// ==========================================

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  trade: "™",
  reg: "®",
  copy: "©",
  times: "×",
  hellip: "…",
};

export function decodeHtmlEntities(
  value: string
): string {
  return value.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (original, entity: string) => {
      if (entity.startsWith("#")) {
        const hexadecimal =
          entity.slice(0, 2).toLowerCase() === "#x";

        const code = parseInt(
          entity.slice(hexadecimal ? 2 : 1),
          hexadecimal ? 16 : 10
        );

        if (
          Number.isInteger(code) &&
          code > 0 &&
          code <= 0x10ffff &&
          !(code >= 0xd800 && code <= 0xdfff)
        ) {
          return String.fromCodePoint(code);
        }

        return original;
      }

      return HTML_ENTITIES[
        entity.toLowerCase()
      ] ?? original;
    }
  );
}

export function cleanResearchText(
  value: unknown
): string {
  if (typeof value !== "string") {
    return "";
  }

  return decodeHtmlEntities(
    value
      .replace(
        /<!--[\s\S]*?-->/g,
        " "
      )
      .replace(
        /<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
        " "
      )
      .replace(
        /<\/?(?:strong|b|em|i|span|mark|sup|sub)\b[^>]*>/gi,
        ""
      )
      .replace(
        /<[^>]*>/g,
        " "
      )
  )
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeResearchText(
  value: unknown
): string {
  return cleanResearchText(value)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeBarcode(
  value: unknown
): string {
  if (typeof value !== "string") {
    return "";
  }

  const barcode = value
    .trim()
    .replace(/[\s-]/g, "");

  return /^\d+$/.test(barcode)
    ? barcode
    : "";
}
