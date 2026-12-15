# STORIES

STORIES is a creative marketplace built from the supplied Google Stitch export. The exported HTML screens are served as static files so their original layouts, responsive variants, assets, and interactions remain intact. The Next.js home route redirects to the Stitch homepage, and its API stores project briefs in Neon Postgres.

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
- Creator profile: `/creator-profile/CreatorProfile.html`

At viewport widths below 1024px, each screen switches to its matching mobile export.
The homepage redirects to the marketplace screen, and screen links route to the matching desktop or mobile version.
Shared interaction polish keeps keyboard focus, motion, compact headers, tactile button states, consistent SaaS card surfaces, and responsive mobile layouts across the exported screens.
Numeric text uses Inter with tabular lining figures, including values rendered dynamically by filters and form interactions.

## Neon Postgres

The project wizard submits briefs to `POST /api/project-briefs`, which validates the request and stores it in `project_briefs`. The API uses the pooled `DATABASE_URL`; schema migrations use the direct `DATABASE_URL_UNPOOLED`.

Apply the checked-in migration to the currently linked Neon branch with:

```bash
npm run db:migrate
```

The migration is idempotent and is stored in `db/migrations/`. Neon CLI writes connection variables to `.env.local` (or `.env` if present); both are ignored by Git.

## Backend status

Neon Postgres is connected for project brief submissions. Wizard drafts and saved creator preferences are stored in the browser. OAuth/authentication, payments, messaging, live creator matching, and booking are not configured. A saved brief does not contact creators. The wizard accepts reference URLs with the brief and lets users select reference files locally, but does not upload those files. Creator and proposal records in the supplied screens are sample design data, not live marketplace results.

The exported designs currently load Tailwind, Inter, Material Symbols, and Stitch imagery from their original external URLs. The supplied ZIP does not contain the image files; the Google-hosted image URLs currently redirect to sign-in outside an authenticated Stitch session. Provide an asset export to bundle those images locally and make the visuals independent of that session.
