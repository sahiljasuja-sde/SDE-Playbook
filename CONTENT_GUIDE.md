# Content Guide

## Add a topic, problem, company, or experience

Copy this template into `src/content/<section-slug>/your-route-name.md`:

```markdown
---
title: My Topic Title
subsection: Your Sidebar Group
order: 10
difficulty: Medium
companies: [Google, Amazon]
tags: [pattern, architecture]
timeComplexity: O(n)
spaceComplexity: O(1)
---

## Overview

Write the full engineering explanation here.

## Example

```cpp
int example() { return 1; }
```

The file name becomes the route. For example, `src/content/dsa/two-sum.md` is available at `/dsa/two-sum`.

## Add a subsection

Set the same `subsection` value in the frontmatter of multiple Markdown files. The left sidebar creates and maintains the accordion automatically.

## Add a top-level section

Add one object to `src/config/sections.config.ts`:

```typescript
{ label: 'System Care', slug: 'system-care', icon: 'network', layout: 'docs', description: 'Operational playbooks' }
```

Then create `src/content/system-care/`. Drop Markdown files into that folder. No router or component changes are required.

## Change the Site Name

Update only `SITE_CONFIG` in `src/config/sections.config.ts`:

```typescript
export const SITE_CONFIG = {
  title: 'SDE Playbook',
  subtitle: 'Interview Prep & Systems Handbook',
}
```

The title is applied to the browser tab, navbar, and print header automatically.

## Progress Backups

Use the Export and Import icons in the navbar. Backups include topic statuses, roadmap milestone arrays, and personal topic notes. Existing `complete:<topic>` values are migrated to `mastered` automatically.

## Supported Frontmatter

- `title`
- `subsection`
- `order`
- `difficulty`
- `companies`
- `tags`
- `role`
- `verdict`
- `timeComplexity`
- `spaceComplexity`
- `metrics`
