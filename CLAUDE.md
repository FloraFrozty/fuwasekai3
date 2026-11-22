# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start the dev server (Turbopack) at http://localhost:3000
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — run ESLint (flat config via `eslint.config.mjs`)

There is no test suite configured yet.

## Architecture

This is a Next.js 16 App Router project (React 19, TypeScript, Tailwind CSS v4), currently at the state produced by `create-next-app` with no custom code added yet.

- `app/` — App Router routes; `app/layout.tsx` defines the root HTML shell and loads the Geist fonts, `app/page.tsx` is the home route.
- `app/globals.css` — Tailwind v4 is loaded via `@import` here (no `tailwind.config.js`); theme tokens are defined with `@theme` in this file.
- Path alias `@/*` maps to the repo root (see `tsconfig.json`).
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, and wires Tailwind's PostCSS-less Turbopack loader for `*.css` via `@tailwindcss/turbopack`.
