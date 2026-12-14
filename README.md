# STORIES

STORIES is a creative marketplace frontend built from the supplied Google Stitch export. The exported HTML screens are served as static files so their original layouts, responsive variants, assets, and interactions remain intact. The Next.js home route redirects to the Stitch homepage.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Included screens

- Marketplace home: `/marketplace-home/MarketplaceHome.html`
- Creator discovery: `/creator-discovery/CreatorDiscovery.html`
- Work gallery: `/work-gallery/WorkGallery.html`
- Project wizard: `/project-wizard/ProjectWizard.html`
- Matching and proposals: `/matching-proposals/MatchingProposals.html`

At viewport widths below 768px, each screen switches to its matching Stitch mobile export.
The supplied export contains these five screen types only; additional page types from the broader product brief are not invented without Stitch references.

## Backend status

No OAuth, authentication, payment provider, messaging service, pricing service, or live matching API is configured. Sign-in, project submission, messaging, draft saving, and booking controls report that their service is unavailable rather than showing a false success. The project wizard validates required fields, updates its indicative estimate, and lets users select reference files locally; files are not uploaded. Creator and proposal records in the Stitch screens are sample design data, not live marketplace results.

The exported designs currently load Tailwind, Inter, Material Symbols, and Stitch imagery from their original external URLs. The supplied ZIP does not contain the image files; the Google-hosted image URLs currently redirect to sign-in outside an authenticated Stitch session. Provide an asset export to bundle those images locally and make the visuals independent of that session.
