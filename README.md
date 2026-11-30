# Sohel — Cosmic Portfolio

A React + Vite + Tailwind CSS portfolio concept. The scene is drawn with SVG/CSS and the starfield/meteors are generated in Canvas; no background image assets are used.

## Requirements
- Node.js 20.19+ or 22.12+ recommended
- npm

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

## Production build
```bash
npm run build
npm run preview
```

## Before publishing
Update placeholder GitHub/LinkedIn URLs and `hello@example.com` in `src/App.jsx`. Add verified publication/patent links and update the project links. This project currently uses generic GitHub links intentionally rather than inventing repository URLs.

## Design notes
- No image assets are used. The lone figure/cliff is composed as SVG shapes and gradients.
- Canvas creates a continuously replenished diagonal meteor shower and subtle stars/dust.
- Motion for React reveals content on scroll.
- Tailwind is installed/configured; the design uses a small custom CSS layer for the cinematic scene and responsive details.
- The canvas respects reduced-motion preference by stopping meteor movement and keeping the scene calm.


## Icon compatibility fix
The GitHub and LinkedIn social links use the supported `ArrowUpRight` icon to avoid missing `Github`/`Linkedin` exports in some installed `lucide-react` builds. Update the placeholder profile URLs in `src/App.jsx` before publishing.
