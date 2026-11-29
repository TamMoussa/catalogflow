# Security Policy

## Development Status

CatalogFlow is an actively developed local-first
application and has not completed a production
security review.

## Reporting Vulnerabilities

Report security concerns privately through GitHub
private vulnerability reporting if enabled.

Do not disclose credentials, confidential data,
or exploitable details in public issues.

## Credentials

- Store API keys in web/.env.local.
- Never commit environment secrets.
- Rotate exposed credentials immediately.
- Configure provider-side spending limits where available.

## Research API

The current research endpoints are intended for local
development.

Existing safeguards are not a replacement for
production authentication and authorization.

## External Content

Treat search results, website content, and imported
files as untrusted data.

Future page retrieval must include SSRF protection,
redirect validation, response limits, timeouts,
and safe parsing.

## Data Protection

Do not commit customer data, private product catalogs,
local workspace backups, research cache files, or
local usage records.

Review third-party API terms before persistent storage
or redistribution of retrieved content.

