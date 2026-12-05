# Security policy

## Supported versions

Only the latest release on `main` (deployed at https://evo-dev-solutions.netlify.app/devdna/) is supported.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting
(_Security → Report a vulnerability_) on this repository. We aim to acknowledge reports within 72 hours.

## Design notes

- Static site, no backend, no cookies, no analytics, no credentials handled.
- Network access limited by CSP to `api.github.com` and `avatars.githubusercontent.com`.
- All GitHub-provided strings (names, bios, repository descriptions, topics) are HTML-escaped before rendering.
- URL parameters are validated against allow-lists and length limits.
- `localStorage` is only used as a one-hour cache of public API responses; failures are ignored.
