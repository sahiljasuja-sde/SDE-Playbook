# Software Engineering Interview Prep & Roadmap

A configuration-driven, dark-mode-first documentation platform built with React, Vite, TypeScript, and Tailwind CSS.

## Development

```bash
npm install
npm run dev
```

## Production

```bash
npm run build
npm run preview
```

The build also creates `dist/404.html` for GitHub Pages SPA route fallback.

For GitHub Pages deployment, set the repository's **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and deploys `dist` with the `/SDE-Playbook/` base path; local builds default to `/`.

## Content

- Add or edit sections in `src/config/sections.config.ts`.
- Add Markdown topics in `src/content/<section-slug>/`.
- Follow `CONTENT_GUIDE.md` for frontmatter and copy-paste templates.
