# SEO Automation MVP

A minimal MVP for a Website SEO + Performance Auditor built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, MongoDB (Mongoose), and NextAuth.

## Features

- GitHub login
- Dashboard overview
- Website URL audits (SEO + performance)
- AI suggestion stubs
- GitHub repo connect

## Getting started

1. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

2. Fill in values for GitHub OAuth and MongoDB.
   - For Lighthouse audits, ensure Chrome is installed or set `CHROME_PATH`.

3. Install dependencies:

   ```bash
   npm install
   ```

4. Run the dev server:

   ```bash
   npm run dev
   ```

## Key routes

- `/` marketing page
- `/login` GitHub auth
- `/dashboard` overview
- `/audits` list + create audits
- `/audits/[id]` audit detail
- `/repos` GitHub repo connections
- `/settings` workspace preferences

## API routes

- `POST /api/audits`
- `GET /api/audits`
- `GET /api/audits/[id]`
- `POST /api/audits/[id]/run`
- `GET /api/repos`
- `POST /api/repos`
- `GET /api/suggestions?auditId=...`
- `POST /api/suggestions`
