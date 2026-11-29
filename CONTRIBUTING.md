# Contributing to CatalogFlow

Thank you for your interest in improving CatalogFlow.

## Areas for Contribution

- Spreadsheet processing
- Product data validation
- Research reliability
- Multilingual content workflows
- Accessibility
- Performance
- Automated testing
- Documentation
- Security improvements

## Development Setup

    git clone https://github.com/TamMoussa/catalogflow.git
    cd catalogflow/web
    npm ci
    npm run dev -- --hostname 127.0.0.1

Online research requires your own API credentials.

## Pull Request Guidelines

- Describe the problem and proposed solution.
- Keep changes focused.
- Preserve existing behavior.
- Use TypeScript types where appropriate.
- Include relevant tests or reproduction steps.
- Document new configuration requirements.
- Never include confidential data or credentials.

## Validation

    npx tsc --noEmit
    npm run lint
    npm run build

Report any checks that cannot be completed.

## Product Data

Use synthetic or appropriately licensed sample data.
Do not submit confidential commercial catalogs.

All contributions are subject to the repository's
existing licensing terms.

