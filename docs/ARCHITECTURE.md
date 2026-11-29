# CatalogFlow Architecture

## Overview

CatalogFlow is a local-first Next.js application
with browser-based workspace persistence and
server-side online research services.

## Catalog Processing

    Excel / CSV
        |
    Import Engine
        |
    Dynamic Column Mapping
        |
    Guideline Validation
        |
    Catalog Audit
        |
    Human Review
        |
    CSV Export

## Online Research

    Imported Catalog
        |
    Research Adapter
        |
    Product Selection
        |
    Research Settings
        |
    Server Research API
        |
    Smart Search / Cache / Usage Control
        |
    Brave Search API
        |
    Preliminary Source Matching
        |
    Research Results

## Application Layers

### Presentation

Next.js, React, TypeScript and Tailwind CSS.

### Catalog Domain

Spreadsheet parsing, field definitions, mapping,
validation and correction workflows.

### Persistence

IndexedDB stores local workspace data.

Project management supports creation, duplication,
backup, restoration and automatic saving.

### Research Services

Server-side modules handle search queries, source
matching, confidence scoring, caching and local
usage accounting.

## Current Limitations

- Research history is not yet persisted per project.
- Search snippets are not verified product pages.
- AI content enrichment is not implemented.
- Preferred source ordering needs refinement.
- Local usage tracking is not a provider invoice.
- Public deployment requires additional security work.

## Planned Architecture

Future modules will introduce verified source evidence,
structured product extraction, AI-assisted enrichment,
field-level guideline validation and human approval.

