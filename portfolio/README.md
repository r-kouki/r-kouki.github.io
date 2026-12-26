# Abderrahman Kouki, portfolio

Static portfolio in French (`/`) and English (`/en/`). No dependencies, no tracking, nothing loaded from other sites.

## Edit and build

- `content.mjs`: every word on the site, in both languages. Keep the two in step.
- `build.mjs`: the page template. Run `node build.mjs` to regenerate `dist/`.
- `dist/site.css` and `dist/site.js`: styles and the small script for the lineage example, the payroll bar and the debate recording. The page also reads without JavaScript.
- `dist/assets/`: portrait, link-preview images, the Archivo font (SIL Open Font License) and a recording from the public `debate-simulator-nomotron` repository.

Project descriptions match what the code contains. Check the code before adding a claim, and keep each status true.

The CVs are `dist/abderrahman-kouki-cv.pdf` (French) and `dist/abderrahman-kouki-cv-en.pdf` (English).

## Hosting

A push to `main` that touches `portfolio/` publishes `portfolio/dist` to `kouki-abderrahmen.tech` through the GitHub Pages workflow. The older compiled site at the repository root is not published.
