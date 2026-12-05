<div align="center">

<img src="public/favicon.svg" width="72" alt="DevDNA logo">

# DevDNA

**The genetic code of a developer, sequenced from public GitHub activity.**

Every repository becomes a gene, every language a colour. One username in, a living double helix and shareable cards out.

[**▶ Live demo**](https://evo-dev-solutions.netlify.app/devdna/) · [Evan You](https://evo-dev-solutions.netlify.app/devdna/?u=yyx990803) · [Linus Torvalds](https://evo-dev-solutions.netlify.app/devdna/?u=torvalds) · [Andrej Karpathy](https://evo-dev-solutions.netlify.app/devdna/?u=karpathy)

[![CI](https://github.com/evo-dev-solutions/devdna/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/devdna/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-ff6ad5.svg)](LICENSE)
![Zero runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-5ee7df.svg)

<img src="docs/screenshot-profile.jpg" alt="DevDNA profile page with the animated double helix" width="100%">

</div>

## What you get

|                               |                                                                                                                                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧬 **A living double helix**  | One base pair per original repository, oldest to newest. Colour = primary language, thickness = stars (log scale), glow = pushed in the last 90 days. Hover or tab through it; Enter opens the repository. |
| 🏷️ **An explained archetype** | Eight traits (Influential, Builder, Polyglot, Maintainer, Collaborator, Very active, Explorer, Veteran), each with its exact rule and the measured value. No black box.                                    |
| 📊 **Interactive charts**     | Language share, repositories created per year, a 13-week activity strip, most-starred and recently active repositories, recurring topics.                                                                  |
| 🎨 **Card studio**            | Four themes (Nebula, Paper, Terminal, Sunset), two formats (1200×630 social, 840×280 README), export as **PNG** (2×) or **SVG**. Avatars are inlined so exports are self-contained.                        |
| 🔗 **Shareable URLs**         | `?u=<login>&theme=<id>&format=readme` recreates exactly what you see.                                                                                                                                      |
| 📎 **README embed**           | Download the README card, drop it in your profile repository, paste the generated snippet.                                                                                                                 |
| 🌍 **English & French**       | English by default, one click to switch to French (`?lang=fr`); cards and charts follow the language.                                                                                                      |
| 🌗 **Light & dark**           | Follows your system, remembers your choice.                                                                                                                                                                |
| 📱 **Mobile-first details**   | The helix turns horizontal on phones; everything reflows.                                                                                                                                                  |

## Honest by design

DevDNA **never invents a statistic**. It only uses public REST endpoints and says so on the page:

- **Languages** – the primary language of each _original_ repository, weighted by the repository `size` field. Not per-file bytes.
- **Activity** – public events from the last 90 days, capped at 300 by GitHub. Private contributions and the contribution calendar
  are not available without authentication, so they are not shown.
- **Truncation** – accounts with more than 300 repositories are analysed on the 300 most recently pushed, and the page says so.
- **Forks** – excluded from stars, languages and the helix (shown separately as "forks réalisés").

<img src="docs/screenshot-card.jpg" alt="A DevDNA card in the Nebula theme" width="100%">

## How it works

```mermaid
flowchart LR
    A[/users/:login/] --> D[analyze.ts<br/>pure functions]
    B[/users/:login/repos ×≤3/] --> D
    C[/users/:login/events/public ×≤3/] --> D
    D --> E[svg.ts<br/>helix · charts · cards]
    E --> F[Page: live helix<br/>in-place animation]
    E --> G[Export: SVG string → Image → canvas → PNG]
```

- **≤ 7 requests per profile**, cached for an hour in `localStorage` (unauthenticated limit: 60/hour per IP).
- **Pure SVG builders**: every visual is a string produced by tested pure functions, reused for the page and the exports.
- **In-place animation**: the helix is built once, then each frame only updates attributes and paint order, so hover and
  keyboard focus survive the rotation. Animation pauses on hover, on focus and under `prefers-reduced-motion`.
- **PNG export**: the card SVG (with a data-URL avatar) is rasterised through an `Image` onto a 2× canvas: no server.

Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started

```bash
git clone https://github.com/evo-dev-solutions/devdna.git
cd devdna
npm install
npm run build && npx serve dist
```

| Script                           | Purpose                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `npx tsx scripts/screenshots.ts` | Regenerates the README screenshots from the fictional fixture (run `npm run build` first) |
| `npm run dev`                    | esbuild watch mode                                                                        |
| `npm run typecheck`              | strict TypeScript (`noUncheckedIndexedAccess`)                                            |
| `npm run lint`                   | ESLint + typescript-eslint                                                                |
| `npm test`                       | 21 unit/integration tests (`node:test`)                                                   |
| `npm run test:e2e`               | 7 Playwright scenarios on the production build, GitHub mocked                             |

## Tech stack

TypeScript · SVG · esbuild · node:test · Playwright · GitHub Actions · Netlify. **Zero runtime dependencies**: one 29 kB script (11 kB gzipped).

## Privacy

Static site; your browser talks to `api.github.com` and `avatars.githubusercontent.com` only. No analytics, no cookies,
no backend. Strict CSP. See [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Ideas: compare two developers side by side, organisation profiles, animated GIF export.

## License

[MIT](LICENSE) © Evo Dev Solutions

<div align="center"><sub>Built by <a href="https://github.com/evo-dev-solutions">Evo Dev Solutions</a> — engineering the extraordinary.</sub></div>
