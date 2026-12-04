# SDE Playbook Update Summary

## What Changed

This update extends the existing React, Vite, TypeScript, and Tailwind application without replacing its documentation architecture.

### Configurable Identity

- Added `SITE_CONFIG` to `src/config/sections.config.ts` with `title: "SDE Playbook"` and `subtitle: "Interview Prep & Systems Handbook"`.
- The title is now applied to the browser document title and navbar badge.
- A print-only title and watermark use the same configuration variables, so changing one object updates the visible identity consistently.

### Three-State Preparation Status

- Added `unsolved`, `revision`, and `mastered` topic states in `src/lib/progress.ts`.
- Existing `complete:<topic>` boolean values are migrated automatically: `true` becomes `mastered`, while `false` or legacy absence becomes `unsolved`.
- Every article has a clickable status pill that cycles through all three states.
- The left sidebar shows gray, amber, or emerald status dots and includes a Needs Revision quick filter.
- Progress now reports mastered and revision counts independently.

Why: binary completion does not distinguish solved work from work that should be reviewed. Three states support a simple spaced-repetition workflow while remaining fully client-side.

### Progress Backup

- Added JSON Export and Import controls to the navbar.
- Export contains topic statuses, milestone checkbox arrays, and scratchpad notes.
- Import validates the schema and merges known fields into `localStorage`.
- Invalid backups show an error toast instead of partially assuming a format.

Why: JSON gives users a transparent, portable backup that can move between browsers without a server or account.

### Scratchpad and Article Tools

- Added a per-topic Notes drawer backed by `localStorage` under `notes:<section>/<slug>`.
- Notes save on every change.
- Added reading-time estimation from Markdown word count.
- Added Previous and Next cards based on sidebar order.

Why: personal recall notes and active navigation reduce context switching during preparation.

### Print / PDF Mode

- Added an Export PDF button that calls `window.print()`.
- Added `@media print` CSS that removes navigation, sidebars, controls, footer UI, and scratchpads.
- Print output uses a light document style, keeps Mermaid diagrams, and avoids breaking code/cards unnecessarily.
- The print page includes a title header, `Sahil Jasuja — https://sahiljasuja-sde.github.io/` footer, and low-opacity watermark.

Why: browser print-to-PDF is client-side and avoids a PDF rendering dependency while preserving Mermaid and code content.

## New Content Sections

- Added `CS Core` to the top-level section registry.
- Added detailed guides for operating systems, DBMS/MVCC, and computer networks.
- Added two specialized job-switch roadmaps to `src/content/roadmap/`.
- Added two HLD trade-off matrices under `src/content/hld/trade-off-comparisons/`.

All additions remain content-driven. A future topic still requires only a Markdown file, and a future top-level section still requires only a registry entry and matching content folder.

## Preservation

The existing 3-column layout, responsive drawers, top-left brand, Markdown `import.meta.glob` discovery, global search, Mermaid rendering, local-storage completion state, and global LinkedIn footer remain in place.

## Data Keys

- `status:<section>/<slug>` — three-state preparation status
- `complete:<section>/<slug>` — compatibility mirror for existing progress code
- `milestones:<section>/<slug>` — roadmap checklist values
- `notes:<section>/<slug>` — per-topic personal notes

## Validation

The implementation should be validated with `npm run build`, including TypeScript diagnostics and static 404 fallback generation.
