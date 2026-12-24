# Detailed Development LLC — Portfolio

Studio portfolio site for Detailed Development LLC, a Phoenix, AZ software studio.

## Stack

- Vite + React 19
- React Router (services homepage with supplementary `/work/:slug` and `/privacy` routes)
- Plain CSS with custom properties — no UI libraries

## Development

This project uses **pnpm** (not npm):

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
```

## Deploying

Static SPA — deploy `dist/` to Vercel, Netlify, or Cloudflare Pages. All three handle the SPA history fallback automatically. For other hosts, rewrite all routes to `/index.html`.

## Structure

- `src/data/work.js` — local project data for the portfolio detail routes.
- `src/components/SelectedWork.jsx` — homepage projects and links. Media lives in `public/projects/`.
- `src/components/Services.jsx` — homepage services. Each row opens the contact form with that service filled in.
- `src/components/home/` — the WebGL hero logo (`logoScene.js`, `logoShaders.js`, `logoShape.js`), project clips, and the sample flyer maker. Browsers without WebGL 2 get the SVG logo from `GlowingLogo.jsx`.
- `src/pages/` — Home (services and inquiries), WorkDetail, Privacy
- `src/components/ContactPopup.jsx` — accessible contact dialog. Sends requests to the WordPress plugin's private inbox at `POST /wp-json/dd/v1/contact` using `VITE_CMS_URL`. Requires DD Portfolio CMS 1.1.0 or newer on the CMS host. See `wordpress/README.md` for installation and notifications.
- `src/components/` — shared components and retained portfolio sections for future use

The flyer demo renders locally. Its event details stay in the page and are separate from the contact form.
