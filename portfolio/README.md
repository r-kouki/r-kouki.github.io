# Abderrahmen Kouki, portfolio

Static portfolio in French (`/`) and English (`/en/`). No dependencies, no tracking, nothing loaded from other sites.

## Edit and build

- `content.mjs`: every word on the site, in both languages. Keep the two in step.
- `build.mjs`: the page template. Run `node build.mjs` to regenerate `dist/`.
- `dist/site.css` and `dist/site.js`: styles and the script for the opening desk, the lineage example, the payroll bar and the debate recording. The page also reads without JavaScript.
- `dist/scene.js`: the 3D opening, in plain WebGL with no library. It loads after the page, never holds up the text, stops drawing when nothing moves, and lowers its resolution or stands still on slow phones. Visitors who ask for reduced motion get a still picture. Without WebGL, or in data-saver mode, the portrait stays and the desk works without 3D.

The desk is a scripted demo and says so on the page: it matches the keywords in `content.mjs` (`auto.tasks`) and calls no AI service. Never put an API key in this site, since everything in it is public.
- `dist/assets/`: portrait, link-preview images, the Archivo font (SIL Open Font License) and a recording from the public `debate-simulator-nomotron` repository.

Project descriptions match what the code contains. Check the code before adding a claim, and keep each status true.

The CVs are `dist/abderrahman-kouki-cv.pdf` (French) and `dist/abderrahman-kouki-cv-en.pdf` (English).

## Hosting

A push to `main` that touches `portfolio/` publishes `portfolio/dist` to `kouki-abderrahmen.tech` through the GitHub Pages workflow. The older compiled site at the repository root is not published.
