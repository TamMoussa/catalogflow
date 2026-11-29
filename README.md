# CatalogFlow

### Intelligent Product Catalog Management

CatalogFlow is a developer-led product catalog management
platform designed to simplify complex e-commerce product
data workflows.

It combines spreadsheet processing, dynamic field mapping,
configurable validation, persistent workspaces, and online
product research in a unified interface.

## The Problem

Managing large product catalogs often requires repetitive
manual work across spreadsheets, supplier documents,
retailer websites, and product information systems.

CatalogFlow aims to reduce this workload while maintaining
data accuracy, traceability, and human control.

## Current Capabilities

- Excel and CSV import
- Multi-file and multi-worksheet processing
- Dynamic column mapping
- Custom product fields
- Configurable validation guidelines
- Catalog quality auditing
- Product search and filtering
- Correction review and approval
- CSV export
- Persistent local workspaces
- Project creation, duplication, backup and restoration
- Automatic workspace saving
- Barcode-based online product research
- Configurable search depth
- Preferred and excluded research domains
- Research source discovery
- Preliminary confidence scoring
- Research caching
- Local API usage and cost tracking
- Sequential batch research

## Development Status

CatalogFlow is currently under active development.

The online research foundation has been implemented and
tested with individual product searches and cache retrieval.

Full product page verification, AI-powered enrichment,
persistent research history, and multilingual content
generation remain under development or planned.

## Technology Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- IndexedDB
- ExcelJS
- Papa Parse
- Brave Search API

## Getting Started

Requirements:

- Node.js compatible with Next.js 16
- npm
- Optional Brave Search API key

Clone the repository:

    git clone https://github.com/TamMoussa/catalogflow.git
    cd catalogflow/web
    npm ci

Create the local environment configuration:

    cp .env.example .env.local

Configure your own Brave Search API key if online
research is required.

Start the development server:

    npm run dev -- --hostname 127.0.0.1

Open http://localhost:3000.

## Validation

    npx tsc --noEmit

Additional build and lint checks:

    npm run build
    npm run lint

## Privacy and Security

CatalogFlow currently uses a local-first workspace model.

Imported catalog data is stored locally in the browser.
Online research sends product search identifiers to the
configured external search provider.

Research usage and cache data are stored locally on the
development server.

Never commit API credentials or confidential catalog data.

The current research API is intended for local development
and is not ready for public production deployment.

See [SECURITY.md](SECURITY.md).

## Roadmap

The project is evolving toward:

- Verified product intelligence
- Structured product data extraction
- English and Arabic content enrichment
- Guideline-aware AI assistance
- Evidence-backed product corrections
- Human-controlled approval workflows
- Advanced spreadsheet export

See [ROADMAP.md](ROADMAP.md).

## Documentation

- [Product Requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Screenshots](docs/SCREENSHOTS.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [AI Development Instructions](CLAUDE.md)

## Contributing

Contributions, bug reports, documentation improvements,
and technical feedback are welcome.

Please review CONTRIBUTING.md before submitting changes.

## License

See the existing LICENSE file for licensing terms.

