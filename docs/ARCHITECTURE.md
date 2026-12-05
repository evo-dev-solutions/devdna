# Architecture

```
src/
├── github.ts   typed REST client: username parsing, pagination (≤3 pages each), error mapping, cache
├── analyze.ts  pure derivations: language shares, year/day buckets, traits, archetype, genes, data notes
├── colors.ts   Linguist colours + stable hash fallback, luminance
├── svg.ts      pure SVG builders: helix geometry/markup, in-place helix updates, charts, cards, themes
├── dom.ts      DOM helpers, toast
└── main.ts     UI controller: loading, rendering, helix animation, tooltips, studio, export, URL state
```

## Data rules

| Metric                 | Source                                    | Notes                                    |
| ---------------------- | ----------------------------------------- | ---------------------------------------- |
| Original repositories  | `repos[].fork === false`                  | forks counted separately                 |
| Stars / forks received | sum over originals                        |                                          |
| Languages              | `repos[].language`, weight `max(1, size)` | primary language only                    |
| Years                  | `repos[].created_at`                      | every year from `user.created_at` to now |
| Activity               | `events[].created_at` (UTC day)           | last 90 days, ≤ 300 events               |
| Recent gene            | `pushed_at` within 90 days                |                                          |

## Traits

Ordered by priority; the first matched trait is the archetype. Thresholds live in `computeTraits` and are rendered verbatim
in the UI together with the measured value.

## Helix

`helixGeometry` maps gene _i_ to an angle `i/n · turns · 2π + phase`; the two strands sit at `±amplitude · sin(angle)` across the
axis, and `cos(angle)` gives the depth used for opacity and paint order. `updateHelix` re-applies geometry to existing nodes, so
DOM identity (hover, focus) is preserved across frames.

## Export

`cardSvg` returns a standalone SVG string (fonts are system stacks; the avatar is a `data:` URL fetched once). PNG export draws it
through an `Image` onto a canvas at 2× and calls `toBlob`.

## Tests

- Unit: analysis invariants (forks excluded, ordering, thresholds, truncation notes, empty accounts), SVG well-formedness for every
  theme × format, escaping of hostile strings, client pagination/limits/errors.
- E2E: calm first visit offline, sequencing, helix mouse + keyboard inspection, studio export (real PNG raster), error states,
  theme persistence, mobile layout.
